import { QueryClient } from '@tanstack/react-query';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { apiErrorCode, parseResponse } from '@ab/client-core';
import { STAND_IN_ERRORS } from '@ab/schedule';
import { conflictsOf, lessonErrorText, monthQuery, overviewQuery, slotsQuery } from './api';
import { overview } from './overview-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ parse: parseResponse });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
afterEach(() => mockApi.reset('read'));

const FROM = new Date('2026-10-02T21:00:00.000Z');
const TO = new Date('2026-10-09T21:00:00.000Z');
const CONFLICT = {
  kind: 'teacher_busy',
  startsAt: '2026-10-04T14:00:00Z',
  endsAt: '2026-10-04T14:45:00Z',
};

describe('error helpers (docs/10 §3 errors)', () => {
  it('reads the domain code of an ApiError', () => {
    expect(apiErrorCode(new ApiError(409, { code: 'slot_taken', message: 'slot_taken' }))).toBe(
      'slot_taken',
    );
    expect(apiErrorCode(new ApiError(400, { message: 'validation_failed' }))).toBeNull();
    expect(apiErrorCode(new Error('network'))).toBeNull();
  });

  it('returns the conflicts of a 409 conflict only', () => {
    const conflict = new ApiError(409, {
      code: 'conflict',
      message: 'conflict',
      conflicts: [CONFLICT],
    });
    expect(conflictsOf(conflict)).toEqual([CONFLICT]);
    expect(conflictsOf(new ApiError(409, { code: 'invalid_transition' }))).toBeNull();
    expect(conflictsOf(new ApiError(409, { code: 'conflict' }))).toEqual([]);
  });

  it('words the known codes in Arabic and falls back to the generic error', () => {
    expect(lessonErrorText(new ApiError(409, { code: 'invalid_transition' }))).toBe(
      t.lessons.invalidTransition,
    );
    expect(lessonErrorText(new ApiError(409, { code: 'slot_taken' }))).toBe(t.lessons.slotTaken);
    expect(lessonErrorText(new ApiError(409, { code: 'not_started' }))).toBe(t.lessons.notStarted);
    expect(lessonErrorText(new ApiError(400, { code: 'no_occurrences' }))).toBe(
      t.lessons.error.no_occurrences,
    );
    expect(lessonErrorText(new ApiError(409, { code: 'gender_rule' }))).toBe(t.genderRule.refused);
    expect(lessonErrorText(new ApiError(500, null))).toBe(t.common.error);
  });

  it('every refusal of a stand-in has its words; those of any move keep their own', () => {
    const ofAnyMove = {
      proposal_pending: t.lessons.error.proposal_pending,
      gender_rule: lessonErrorText(new ApiError(409, { code: 'gender_rule' })),
    };
    expect(ofAnyMove.gender_rule).toBe(t.genderRule.refused);
    const words = { ...t.hr.standIn.errors, ...ofAnyMove };
    for (const code of STAND_IN_ERRORS)
      expect(lessonErrorText(new ApiError(409, { code }))).toBe(words[code]);
  });

  it('a course booking or change refusal names its code, never the generic retry (owner 2026-10-18)', () => {
    const refusals = [
      [400, 'starts_at_mismatch'],
      [400, 'starts_before_course'],
      [400, 'starts_before_subscription'],
      [400, 'no_change'],
      [409, 'course_changed'],
      [409, 'course_exists'],
      [409, 'start_date_changed'],
    ] as const;
    for (const [status, code] of refusals) {
      expect(lessonErrorText(new ApiError(status, { code }))).toBe(t.booking.error[code]);
      expect(t.booking.error[code]).not.toBe(t.common.error);
    }
  });
});

describe('query keys', () => {
  it('overviewQuery sends the UTC window under the lessons key', () => {
    const q = overviewQuery({ from: FROM, to: TO });
    expect(q.queryKey).toEqual([
      'lessons',
      'overview',
      'from=2026-10-02T21%3A00%3A00.000Z&to=2026-10-09T21%3A00%3A00.000Z',
    ]);
  });

  it('monthQuery reads the month window under the lessons key and keeps the last month', async () => {
    const window = { from: '2026-09-25T21:00:00.000Z', to: '2026-11-06T21:00:00.000Z' };
    const q = monthQuery(window);
    expect(q.queryKey.slice(0, 2)).toEqual(['lessons', 'month']);
    expect(q.placeholderData).toBeDefined();
    mockApi.onRead(() => Promise.resolve({ ...window, teachers: [], lessons: [] }));
    await new QueryClient().query(q);
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/lessons/month?from=2026-09-25T21%3A00%3A00.000Z&to=2026-11-06T21%3A00%3A00.000Z',
    });
  });

  it('slotsQuery joins student ids with commas and omits an empty list', () => {
    const base = { teacherId: 't1', from: FROM, to: TO, durationMin: 45 };
    expect(String(slotsQuery({ ...base, studentIds: ['a', 'b'] }).queryKey.at(-1))).toContain(
      '"studentIds":"a,b"',
    );
    expect(String(slotsQuery({ ...base, studentIds: [] }).queryKey.at(-1))).not.toContain(
      'studentIds',
    );
  });

  it('slotsQuery sends excludeCourse only when a course is moving («تغيير أيام الحلقات»)', () => {
    const base = { teacherId: 't1', from: FROM, to: TO, durationMin: 45, studentIds: ['a'] };
    expect(String(slotsQuery({ ...base, excludeCourse: 'sub-1' }).queryKey.at(-1))).toContain(
      '"excludeCourse":"sub-1"',
    );
    expect(String(slotsQuery(base).queryKey.at(-1))).not.toContain('excludeCourse');
  });
});

describe('GET /lessons/overview through its route object', () => {
  const read = () => new QueryClient().query(overviewQuery({ from: FROM, to: TO }));

  it('asks the window and keeps a well-formed answer', async () => {
    mockApi.onRead(() => overview([]));
    await expect(read()).resolves.toEqual(overview([]));
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/lessons/overview?from=2026-10-02T21%3A00%3A00.000Z&to=2026-10-09T21%3A00%3A00.000Z',
    });
  });

  it('rejects an answer that is not an overview', async () => {
    mockApi.onRead(() => ({ teachers: 'none' }));
    await expect(read()).rejects.toMatchObject({ body: { code: 'bad_response' } });
  });
});

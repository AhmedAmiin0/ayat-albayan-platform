import { courseCardSchema } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../core/http';
import {
  courseAwaited,
  courseExtendErrorCode,
  extendOffered,
  hasCardLessons,
  readLessonAt,
  statusRoute,
} from './course-card';

const CARD = {
  subscriptionId: 'sub1',
  course: {
    ...{ teacherName: 'فاطمة', days: [{ weekday: 0, startTimeLocal: '18:30' }], tz: 'Asia/Riyadh' },
    ...{ endsOn: '2026-11-24', lastAt: null, lessonsTotal: 12, unbooked: 2 },
  },
  upcoming: [{ id: 'l1', startsAt: '2026-11-17T15:30:00Z', status: 'confirmed' }],
};

describe('«الدورة والباقة» paths and rules (owner 2026-11-17)', () => {
  it('parses the card; «مدّ الجدول» only with lessons left without a date', () => {
    const card = courseCardSchema.parse(CARD);
    expect(extendOffered(card)).toBe(true);
    expect(extendOffered({ ...card, course: { ...CARD.course, unbooked: 0 } })).toBe(false);
    expect(extendOffered(undefined)).toBe(false);
  });

  it('the days of an active package with lessons left and no course can be booked', () => {
    const pkg = { lessonsTotal: 8, used: 0, paid: 1, owed: 1, currency: 'SAR', projectedEndAt: null };
    const card = (status: string, left: number) =>
      courseCardSchema.parse({ ...CARD, course: null, package: { ...pkg, status, left } });
    const open = card('active', 8);
    expect(courseAwaited(open)).toBe(true);
    expect(courseAwaited(card('unpaid', 8))).toBe(false);
    expect(courseAwaited(card('active', 0))).toBe(false);
    expect(courseAwaited({ ...open, package: null })).toBe(false);
    expect(courseAwaited(courseCardSchema.parse(CARD))).toBe(false);
    expect(courseAwaited(undefined)).toBe(false);
  });

  it('a student on a shared course books only the lessons without a date', () => {
    const pkg = { lessonsTotal: 8, used: 0, left: 8, paid: 1, owed: 1, currency: 'SAR' };
    const held = { ...pkg, status: 'active', projectedEndAt: null };
    const card = (toBook: number | null) =>
      courseCardSchema.parse({
        ...{ ...CARD, course: null, package: held, shared: { toBook, courses: [] } },
      });
    expect([card(2), card(0), card(null)].map(courseAwaited)).toEqual([true, false, true]);
    const own = courseCardSchema.parse(CARD);
    const shown = [card(2), own, { ...own, course: null }, undefined].map(hasCardLessons);
    expect(shown).toEqual([true, true, false, false]);
  });

  it('«موقوف مؤقتًا» opens the pause, «متوقف» the stop, the rest are set at once', () => {
    expect([statusRoute('paused'), statusRoute('churned'), statusRoute('active')]).toEqual([
      'pause',
      'stop',
      'set',
    ]);
  });

  it("«مدّ الجدول»'s refusals in words; anything else is generic", () => {
    expect(courseExtendErrorCode(new ApiError(409, { code: 'course_paused' }))).toBe(
      'course_paused',
    );
    expect(courseExtendErrorCode(new ApiError(409, { code: 'gender_rule' }))).toBe('gender_rule');
    expect(courseExtendErrorCode(new ApiError(500, { code: 'boom' }))).toBe('generic');
  });

  it('a card lesson is read over the minute it starts, then picked by id', async () => {
    const api = mockCall();
    api.onRead(() => [{ id: 'a' }, { id: 'b' }]);
    expect(await readLessonAt(api.call, { id: 'b', startsAt: '2099-10-04T14:00:00Z' })).toEqual({
      id: 'b',
    });
    expect(api.reads()).toContainEqual({
      method: 'GET',
      path: '/lessons?from=2099-10-04T14%3A00%3A00.000Z&to=2099-10-04T14%3A01%3A00.000Z',
    });
    expect(await readLessonAt(api.call, { id: 'c', startsAt: '2099-10-04T14:00:00Z' })).toBeNull();
  });
});

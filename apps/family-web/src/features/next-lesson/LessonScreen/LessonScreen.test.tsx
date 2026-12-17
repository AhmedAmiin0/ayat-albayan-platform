import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { kid, lesson, portalApi } from '@ab/web-kit/testing';
import { renderAt } from '@/test/render-at';
import { LessonScreen } from './LessonScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const EARLY = new Date('2026-10-26T10:00:00.000Z');
const S = t.portal.lessonScreen;
const PREPARE = {
  homework: 'مراجعة جزء عم',
  next_plan: null,
  report_id: 'r1',
  lesson_starts_at: '2026-10-20T16:00:00.000Z',
};
const own = () =>
  lesson({ status: 'scheduled', family: { group: false, counts: false, request: null } });

function show(lessons: object) {
  const portal = portalApi({ lessons });
  mockApi.onRead(async ({ path }) => (path.endsWith('/resources') ? { items: [] } : portal(path)));
  renderAt(<LessonScreen student={kid()} own={false} />);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(EARLY);
});

afterEach(() => {
  vi.useRealTimers();
  mockApi.reset();
});

describe('the student lesson screen (docs/72 Part 7 item 7)', () => {
  it('next lesson → resources → last report → «طلب تغيير الموعد», in that order', async () => {
    show({ lessons: [own()], prepare: PREPARE });
    await screen.findByRole('heading', { name: S.reschedule });
    const names = screen.getAllByRole('heading').map((h) => h.textContent);
    expect(names).toEqual([t.portal.nextLesson, S.resources, S.lastReport, S.reschedule]);
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: '/portal/students/s1/lessons/l1/resources',
    });
  });

  it('nothing booked and no report yet: only the next lesson’s quiet line', async () => {
    show({ lessons: [] });
    expect(await screen.findByText(t.portal.lessonsEmpty)).toBeTruthy();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(mockApi.reads().some((r) => r.path.endsWith('/resources'))).toBe(false);
  });
});

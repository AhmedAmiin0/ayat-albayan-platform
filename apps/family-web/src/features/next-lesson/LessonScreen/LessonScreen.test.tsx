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

const HELD = 'l0';
const held = {
  ...{ lesson_id: HELD, starts_at: '2026-10-25T16:00:00.000Z', ends_at: '2026-10-25T16:30:00.000Z' },
  ...{ teacher: { display_name_ar: 'أبرار', display_name_en: null }, outcome: 'attended' },
  ...{ absence_reason: null, report_id: null, recording_id: null },
};
const resource = (lessonId: string) => ({
  ...{ id: `${lessonId}-r`, lesson_id: lessonId, kind: 'link', title: `ورد ${lessonId}` },
  ...{ url: 'https://example.org/w', mime: null, size_bytes: null, duration_ms: null },
  created_at: '2026-10-25T16:10:00.000Z',
});
const resourcesOf = (path: string) => {
  const id = /lessons\/([^/]+)\/resources$/.exec(path)?.[1] ?? '';
  return { items: id === HELD ? [resource(HELD)] : [] };
};

function show(lessons: object, attended?: object) {
  const portal = portalApi({ lessons, ...(attended && { attended }) });
  mockApi.onRead(async ({ path }) => (path.endsWith('/resources') ? resourcesOf(path) : portal(path)));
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

  it('after a lesson: the last held lesson’s materials stay, under «مواد الحلقة السابقة»', async () => {
    show({ lessons: [own()] }, { rows: [held], next_cursor: null });
    expect(await screen.findByRole('heading', { name: S.previousResources })).toBeTruthy();
    expect(await screen.findByText(`ورد ${HELD}`)).toBeTruthy();
    const names = screen.getAllByRole('heading').map((h) => h.textContent);
    expect(names.slice(0, 3)).toEqual([t.portal.nextLesson, S.resources, S.previousResources]);
  });

  it('no lesson ahead: the last held lesson’s materials still show', async () => {
    show({ lessons: [] }, { rows: [held], next_cursor: null });
    expect(await screen.findByText(`ورد ${HELD}`)).toBeTruthy();
  });
});

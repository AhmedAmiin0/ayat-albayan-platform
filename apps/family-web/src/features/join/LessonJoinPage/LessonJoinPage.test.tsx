import { lessonWhenAt } from '@ab/shared';
import { cleanup, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { renderAt } from '@/test/render-at';
import { LessonJoinPage } from './LessonJoinPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const LESSON = '22222222-2222-4222-8222-222222222222';
const MEET = 'https://meet.google.com/abc-defg-hij';
const PATH = `/portal/lessons/${LESSON}/join-target`;

/** The join target of a 16:00Z lesson in Cairo (18:00 there), its window opening at 15:45Z. */
const target = (over: object = {}) => ({
  lesson_id: LESSON,
  student_id: '11111111-1111-4111-8111-111111111111',
  tz: 'Africa/Cairo',
  starts_at: '2026-12-17T16:00:00.000Z',
  ends_at: '2026-12-17T16:30:00.000Z',
  opens_at: '2026-12-17T15:45:00.000Z',
  state: 'open',
  url: MEET,
  server_now: '2026-12-17T15:50:00.000Z',
  ...over,
});

function show(answer: () => Promise<unknown>) {
  mockApi.onRead(({ path }) => (path === PATH ? answer() : undefined));
  const opened = vi.spyOn(window, 'open');
  renderAt(<LessonJoinPage lessonId={LESSON} />, `/lesson/${LESSON}`);
  return opened;
}

afterEach(() => {
  mockApi.reset('read');
  vi.restoreAllMocks();
});

describe('/lesson/<id> from a join link (docs/71 Part 3)', () => {
  it('open: one large «ادخل الحلقة» link to the Meet in a new tab, nothing opens by itself', async () => {
    const opened = show(async () => target());
    const join = await screen.findByRole('link', { name: new RegExp(`^${t.portal.join}`) });
    expect(join.getAttribute('href')).toBe(MEET);
    expect(join.getAttribute('target')).toBe('_blank');
    expect(join.getAttribute('rel')).toBe('noopener noreferrer');
    expect(join.className).toContain('bg-primary');
    expect(join.className).toContain('min-h-12');
    expect(screen.getByRole('heading', { name: t.portal.joinLink.title })).toBeTruthy();
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(opened).not.toHaveBeenCalled();
  });

  it('early: the start on the student’s clock and when the way in opens, no link', async () => {
    show(async () => target({ state: 'early', url: null }));
    const at = new Date('2026-12-17T16:00:00.000Z');
    const time = lessonWhenAt(at, { tz: 'Africa/Cairo', cycle: '12', locale: 'ar' });
    const line = t.portal.joinLink.early.replace('{time}', time);
    expect(await screen.findByText(line)).toBeTruthy();
    expect(time).toContain('6:00');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('ended, cancelled, or open with no link: the plain line for each', async () => {
    const cases = [
      [{ state: 'ended', url: null }, t.portal.closed],
      [{ state: 'cancelled', url: null }, t.portal.cancelled],
      [{ state: 'open', url: null }, t.portal.joinLink.noLink],
    ] as const;
    for (const [over, line] of cases) {
      show(async () => target(over));
      expect(await screen.findByText(line)).toBeTruthy();
      expect(screen.queryByRole('link', { name: t.portal.join })).toBeNull();
      cleanup();
    }
  });

  it('not this login’s lesson (404): «لم نجد ما تبحث عنه» and the way home', async () => {
    show(async () => Promise.reject(new ApiError(404)));
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    const home = screen.getByRole('link', { name: t.familyWeb.routeError.home });
    expect(home.getAttribute('href')).toBe('/portal');
  });

  it('another failure keeps the retry line, not the not-found view', async () => {
    show(async () => Promise.reject(new ApiError(500)));
    expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
    expect(screen.queryByText(t.common.notFound)).toBeNull();
  });
});

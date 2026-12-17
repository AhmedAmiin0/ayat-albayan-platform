import { describe, expect, it } from 'vitest';
import type { FamilyJoinState } from '@ab/shared';
import { PORTAL_KEY, PORTAL_REFRESH_MS, portalQueries } from './portal-api';
import { portalSends } from './portal-sends';
import { parsedCall } from '../../core/http/testing/answering-call';

const L = '22222222-2222-4222-8222-222222222222';
const answers: Record<string, unknown> = {
  '/portal/me': { kind: 'guardian', students: [], renew_url: null },
  '/portal/students/s1/lessons': { lessons: [] },
  '/portal/students/s1/reports': { reports: [] },
  '/portal/students/s1/package': { package: null },
  '/portal/students/s1/history?status=absent': { rows: [], next_cursor: 'c1' },
  '/portal/students/s1/history?status=absent&cursor=c1': { rows: [], next_cursor: null },
  [`/portal/lessons/${L}/join-target`]: {
    lesson_id: L,
    student_id: L,
    tz: 'Africa/Cairo',
    starts_at: '2026-12-17T16:00:00.000Z',
    ends_at: '2026-12-17T16:30:00.000Z',
    opens_at: '2026-12-17T15:45:00.000Z',
    state: 'early',
    url: null,
    server_now: '2026-12-17T15:00:00.000Z',
  },
};
const api = parsedCall();
api.onRead(({ path }) => answers[path]);
api.onWrite(() => ({ url: 'https://x.example.org', expires_at: 'z' }));
const q = portalQueries(api.call);

describe('portal reads', () => {
  it('keys are the path segments under ["portal"]; the lessons poll every 30 s', async () => {
    expect(q.portalHomeQuery.queryKey).toEqual(['portal', 'me']);
    expect(q.portalHomeQuery.queryKey.slice(0, 1)).toEqual(PORTAL_KEY);
    expect(q.portalLessonsQuery('s1').refetchInterval).toBe(PORTAL_REFRESH_MS);
    expect(q.portalLessonsQuery('s1').refetchOnWindowFocus).toBe(true);
    await expect(q.portalHomeQuery.queryFn()).resolves.toMatchObject({ kind: 'guardian' });
    await expect(q.portalReportsQuery('s1').queryFn()).resolves.toEqual({ reports: [] });
  });

  it('the package view fills the defaults of an older API', async () => {
    await expect(q.portalPackageQuery('s1').queryFn()).resolves.toEqual({
      package: null,
      payments: [],
      payment_instructions: '',
    });
  });

  it('an answer outside the schema is refused (rule 12)', async () => {
    api.answer('GET', '/portal/students/s1/lessons', { lessons: 'nope' });
    await expect(q.portalLessonsQuery('s1').queryFn()).rejects.toThrow();
  });

  it('history pages walk the cursor until null', async () => {
    const pages = q.portalHistoryQuery({ studentId: 's1', status: 'absent' });
    expect(pages.queryKey).toEqual([
      'portal',
      'students',
      's1',
      'history',
      'list',
      { status: 'absent' },
    ]);
    const first = await pages.queryFn({ pageParam: pages.initialPageParam });
    expect(pages.getNextPageParam(first)).toBe('c1');
    const last = await pages.queryFn({ pageParam: 'c1' });
    expect(pages.getNextPageParam(last)).toBeUndefined();
  });

  it('the report page by the report id, not retried', async () => {
    const view = q.reportPageByIdQuery('r1');
    expect([view.queryKey, view.retry]).toEqual([['report-pages', 'by-report', 'r1'], false]);
    api.answer('GET', '/report-pages/by-report/r1', {});
    await expect(view.queryFn()).rejects.toThrow();
    expect(api.reads().at(-1)).toEqual({ method: 'GET', path: '/report-pages/by-report/r1' });
  });
});

const LESSON = '/portal/students/s1/lessons/l1';

describe('the join target read (docs/71 Part 3)', () => {
  it('the join target by lesson, a 404 not retried', async () => {
    const target = q.portalJoinTargetQuery(L);
    expect(target.queryKey).toEqual(['portal', 'lessons', L, 'join-target']);
    expect(target.retry).toBe(false);
    await expect(target.queryFn()).resolves.toMatchObject({ state: 'early', url: null });
  });

  it('polled only while the window is ahead: an open one would re-sign a classroom link', () => {
    const every = q.portalJoinTargetQuery(L).refetchInterval;
    const at = (state?: FamilyJoinState) =>
      every({ state: { data: state ? { state } : undefined } });
    expect(at('early')).toBe(PORTAL_REFRESH_MS);
    expect([at('open'), at('ended'), at('cancelled'), at()]).toEqual([false, false, false, false]);
  });
});

describe('portal sends', () => {
  const sends = portalSends(api.call);
  const lastWrite = () => api.writes().at(-1);
  const posted = (path: string) => ({ method: 'POST', path });
  it('mints a signed file link per tap', async () => {
    await sends.fileUrl({ studentId: 's1', kind: 'recordings', id: 'rec1' });
    const sent = '/portal/students/s1/recordings/rec1/url';
    expect(lastWrite()).toEqual(posted(sent));
    await sends.fileUrl({ studentId: 's1', kind: 'reports', id: 'r1' });
    const report = '/portal/students/s1/reports/r1/url';
    expect(lastWrite()).toEqual(posted(report));
  });

  it('asks our classroom to admit the student, and checks the room answer', async () => {
    const room = { url: 'wss://lk.example.org', token: 't', room: 'lesson-l1', role: 'guest' };
    api.answer('POST', `${LESSON}/join`, room);
    await expect(sends.join({ studentId: 's1', lessonId: 'l1' })).resolves.toEqual(room);
    expect(lastWrite()).toEqual(posted(`${LESSON}/join`));
    api.answer('POST', `${LESSON}/join`, { ...room, role: 'owner' });
    await expect(sends.join({ studentId: 's1', lessonId: 'l1' })).rejects.toThrow();
  });

  it('asks for the signed room link the phone browser opens, and checks its shape', async () => {
    const link = { url: 'https://app.example.org/join/x', expires_at: '2026-10-27T16:45:00.000Z' };
    api.answer('POST', `${LESSON}/room-link`, link);
    await expect(sends.roomLink({ studentId: 's1', lessonId: 'l1' })).resolves.toEqual(link);
    expect(lastWrite()).toEqual(posted(`${LESSON}/room-link`));
    api.answer('POST', `${LESSON}/room-link`, { url: 'x' });
    await expect(sends.roomLink({ studentId: 's1', lessonId: 'l1' })).rejects.toThrow();
  });

  it('asks for a guest seat in a meeting the student was invited to, and checks it', async () => {
    const path = '/portal/students/s1/meetings/m1/join';
    const room = { url: 'wss://lk.example.org', token: 't', room: 'meeting-m1', role: 'guest' };
    api.answer('POST', path, room);
    await expect(sends.meetingJoin({ studentId: 's1', meetingId: 'm1' })).resolves.toEqual(room);
    expect(lastWrite()).toEqual(posted(path));
    api.answer('POST', path, { ...room, token: 1 });
    await expect(sends.meetingJoin({ studentId: 's1', meetingId: 'm1' })).rejects.toThrow();
  });
});

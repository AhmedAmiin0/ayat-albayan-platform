import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { SameHourLesson } from '@/modules/teaching/lesson-links';
import { LessonStatusService } from '@/modules/teaching/lessons';
import { PortalLessonsRepo } from './lessons/portal-lessons.repo';
import { L1, lessonRow, portalApp, S1, S3 } from './portal.fakes';

type App = Awaited<ReturnType<typeof portalApp>>;
type Rows = Record<string, ReturnType<typeof lessonRow>>;

const L2 = 'e1000000-0000-4000-8000-000000000002';
const ASKED_FOR = { expectedStartsAt: '2026-10-27T16:00:00Z' };
const MOVED = lessonRow({ status: 'rescheduled' });

describe('«سأحضر» to a push sent before a stand-in was set (docs/81 §5.7)', () => {
  let t: App;
  const spies = { confirm: vi.fn(), after: vi.fn() };
  const confirm = (body: object = ASKED_FOR, student = S1) =>
    t.app.inject({
      method: 'POST',
      url: `/portal/students/${student}/lessons/${L1}/confirm`,
      headers: { authorization: 'Bearer guardianA' },
      payload: body,
    });
  /** The student's own lessons by id; any other id is not theirs. */
  const world = (rows: Rows, next: string | null = L2) => {
    const one: PortalLessonsRepo['one'] = async (ask) => rows[ask.lessonId] ?? null;
    vi.spyOn(t.app.get(PortalLessonsRepo), 'one').mockImplementation(one);
    spies.after.mockResolvedValue(next);
  };

  beforeAll(async () => {
    t = await portalApp();
    vi.spyOn(t.app.get(LessonStatusService), 'confirm').mockImplementation(spies.confirm);
    vi.spyOn(t.app.get(SameHourLesson), 'after').mockImplementation(spies.after);
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    Object.values(spies).forEach((spy) => spy.mockReset());
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-25T08:00:00.000Z'));
  });

  it('confirms the lesson that took its place, and answers for it', async () => {
    world({ [L1]: MOVED, [L2]: lessonRow({ id: L2, status: 'scheduled' }) });
    const res = await confirm();
    expect([res.statusCode, res.json()]).toEqual([
      200,
      { lesson_id: L2, status: 'scheduled', counts: false },
    ]);
    expect(spies.after).toHaveBeenCalledWith(MOVED);
    expect(spies.confirm).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ lessonId: L2, anyLesson: true }),
    );
  });

  it('still asks for the start the push named', async () => {
    world({ [L1]: MOVED, [L2]: lessonRow({ id: L2, status: 'scheduled' }) });
    const res = await confirm({ expectedStartsAt: '2026-10-27T17:00:00Z' });
    expect([res.statusCode, res.json().code]).toEqual([409, 'lesson_moved']);
    expect(spies.confirm).not.toHaveBeenCalled();
  });

  it.each<[string, Rows, string | null]>([
    ['another hour, or the part is off', { [L1]: MOVED }, null],
    ['the student is not on the new lesson', { [L1]: MOVED }, L2],
    [
      'the new lesson is closed',
      { [L1]: MOVED, [L2]: lessonRow({ id: L2, status: 'excused' }) },
      L2,
    ],
  ])('%s: 409 as before, nothing confirmed', async (_, rows, next) => {
    world(rows, next);
    const res = await confirm();
    expect([res.statusCode, res.json().code]).toEqual([409, 'lesson_started']);
    expect(spies.confirm).not.toHaveBeenCalled();
  });

  it('another family’s student: 404 before any lesson is read', async () => {
    world({ [L1]: MOVED });
    t.lessons.one.mockClear();
    expect((await confirm(ASKED_FOR, S3)).statusCode).toBe(404);
    expect(t.lessons.one).not.toHaveBeenCalled();
    expect(spies.after).not.toHaveBeenCalled();
  });
});

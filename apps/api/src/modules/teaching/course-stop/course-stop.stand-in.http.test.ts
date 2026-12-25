import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, REQ, STOPPED, STUDENT, stopApp, SUB } from './course-stop.fakes';

// Whoever was called in by name for a lesson of a stopped course hears it (docs/81-hr.md §5.7).
type App = Awaited<ReturnType<typeof stopApp>>;
const URL = `/students/${STUDENT}/course-stop`;
const BODY = { subscriptionId: SUB, reason: 'سفر الأسرة', clientRequestId: REQ };
const standIn = (id: string, starts_at: string, teacher_id = 'stand-in') => ({
  id,
  starts_at,
  teacher_id,
  stand_in_for: 'regular',
});
const FIRST = standIn('l1', '2026-11-01T14:00:00+00:00');
const LATER = standIn('l3', '2026-11-08T14:00:00+00:00');
const toldOf = (lessonId: string) => ({
  kind: 'lesson_cancelled',
  lessonId,
  actorId: ADMIN,
  audience: 'teacher',
});

describe('POST /students/:id/course-stop: the stand-in', () => {
  let t: App;
  beforeAll(async () => {
    t = await stopApp();
  }, 60_000);
  afterAll(() => t.app.close());
  beforeEach(() => t.reset());

  const stop = async () =>
    (await t.call({ method: 'POST', url: URL, token: 'admin', body: BODY })).statusCode;
  const told = () => t.m.events.scheduleChanged.mock.calls.map(([change]) => change);

  it('hears it once, for the first lesson that goes', async () => {
    t.m.repo.standIns.mockResolvedValue([LATER, FIRST]);
    expect(await stop()).toBe(201);
    expect(t.m.repo.standIns).toHaveBeenCalledWith(STOPPED.cancelled_lessons);
    expect(told()).toEqual([toldOf('l1')]);
  });

  it('two stand-ins each hear their own', async () => {
    const other = standIn('l2', '2026-11-03T14:00:00+00:00', 'another');
    t.m.repo.standIns.mockResolvedValue([FIRST, other, LATER]);
    await stop();
    expect(told()).toEqual([toldOf('l1'), toldOf('l2')]);
  });

  it('nobody stands in: nobody is told, as before', async () => {
    expect(await stop()).toBe(201);
    expect(told()).toEqual([]);
  });

  it('a replay names the same lesson again, so its keys let nothing ring twice', async () => {
    t.m.repo.standIns.mockResolvedValue([FIRST, LATER]);
    await stop();
    t.m.repo.stop.mockResolvedValue({ ...STOPPED, replayed: true });
    await stop();
    expect(told()).toEqual([toldOf('l1'), toldOf('l1')]);
  });

  it('a read that fails holds up neither the stop nor its money', async () => {
    t.m.repo.standIns.mockRejectedValue(new Error('db_down'));
    expect(await stop()).toBe(201);
    expect(t.m.writes.recorded).toHaveBeenCalledTimes(1);
  });
});

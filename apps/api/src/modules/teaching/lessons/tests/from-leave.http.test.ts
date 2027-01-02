import type { Gender } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { conflict } from '@/common/http/errors';
import { TeacherFit } from '@/modules/people/teachers';
import { LESSON_ID, lessonRow, OTHER_TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import { AskedLessonsRepo } from '@/modules/teaching/lessons/reschedule/stand-in/asked';
import { askedLesson } from '@/modules/teaching/lessons/reschedule/stand-in/asked/asked-lesson.mapper';
import { StandInTeachersRepo } from '@/modules/teaching/lessons/reschedule/stand-in/teachers';
import { aLessonRow } from '@/modules/teaching/lessons/reschedule/stand-in/tests/asked-lesson.builder';
import { LeaveDecisionsRepo } from '@/modules/teaching/lessons/store/leave-decision';
import { lessonsApp } from '@/modules/teaching/lessons/test-app';

const LEAVE = '00000000-0000-4000-8000-0000000000f1';
const SAME = '2026-10-04T14:00:00.000Z';
const PART_ON = { ...SETTING_DEFAULTS, hr_enabled: true, hr_leave_lessons_enabled: true };

const STAND_IN = { scope: 'one', startsAt: SAME, teacherId: OTHER_TEACHER_ID, timeOffId: LEAVE };
const ANOTHER_TIME = { scope: 'one', startsAt: '2026-10-05T14:00:00.000Z', timeOffId: LEAVE };
const DECISIONS = [
  ['a stand-in', 'reschedule', STAND_IN],
  ['another time', 'reschedule', ANOTHER_TIME],
  ['a cancel', 'cancel', { scope: 'one', by: 'teacher', reason: 'إجازة', timeOffId: LEAVE }],
] as const;

let h: Awaited<ReturnType<typeof lessonsApp>>;
const send = (route: string, body: object) =>
  h.call({ method: 'POST', url: `/lessons/${LESSON_ID}/${route}`, body });
const picked = (gender: Gender) =>
  vi
    .spyOn(h.app.get(StandInTeachersRepo, { strict: false }), 'picked')
    .mockResolvedValue({ id: OTHER_TEACHER_ID, gender, status: 'active', is_test: false });
const waits = (answer: boolean) =>
  vi.spyOn(h.app.get(LeaveDecisionsRepo, { strict: false }), 'waits').mockResolvedValue(answer);

describe('a decision sent from the page of a leave (docs/83 §5.3)', () => {
  beforeAll(async () => {
    h = await lessonsApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    h.reset();
    vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z'), toFake: ['Date'] });
    h.settings.all.mockResolvedValue(PART_ON);
    h.teachers.get.mockResolvedValue({ id: OTHER_TEACHER_ID, meeting_link: null });
    vi.spyOn(h.app.get(TeacherFit, { strict: false }), 'assertPair').mockResolvedValue();
    picked('female');
    const asked = vi.spyOn(h.app.get(AskedLessonsRepo, { strict: false }), 'one');
    asked.mockResolvedValue(askedLesson(aLessonRow().build()));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it.each(DECISIONS)('%s: 409 leave_decided when somebody answered', async (_what, route, body) => {
    const asked = waits(false);
    const res = await send(route, body);
    expect([res.statusCode, res.json().code]).toEqual([409, 'leave_decided']);
    expect(asked).toHaveBeenCalledWith({ lessonId: LESSON_ID, timeOffId: LEAVE });
    expect(h.writer.apply).not.toHaveBeenCalled();
    expect(h.notices.lesson).not.toHaveBeenCalled();
  });

  it.each(DECISIONS)('%s is written while the lesson waits', async (_what, route, body) => {
    waits(true);
    expect((await send(route, body)).statusCode).toBe(200);
    expect(h.writer.apply).toHaveBeenCalledOnce();
    const waiting = { lesson_id: LESSON_ID, time_off_id: LEAVE };
    expect(h.writer.apply.mock.calls[0]?.[0]).toMatchObject({ waiting_in_leave: waiting });
  });

  it.each(DECISIONS)('%s: answered in the same moment, 409 too', async (_what, route, body) => {
    waits(true);
    h.writer.apply.mockRejectedValue(conflict('leave_decided'));
    const res = await send(route, body);
    expect([res.statusCode, res.json().code]).toEqual([409, 'leave_decided']);
    expect(h.notices.lesson).not.toHaveBeenCalled();
  });

  it.each(DECISIONS)('%s: the answer says that somebody is told', async (_what, route, body) => {
    waits(true);
    const answer = (await send(route, { ...body, expectedStartsAt: SAME })).json();
    expect([answer].flat()[0]).toMatchObject({ told: true });
  });

  it.each(DECISIONS.slice(1))('%s saved after the hour came: nobody is', async (_w, route, body) => {
    waits(true);
    vi.setSystemTime('2026-10-04T14:00:01.000Z');
    const answer = (await send(route, { ...body, expectedStartsAt: SAME })).json();
    expect([answer].flat()[0]).toMatchObject({ told: false });
  });

  it.each(DECISIONS)('%s from the schedule says nothing of it', async (_what, route, body) => {
    const { timeOffId: _leave, ...fromSchedule } = body;
    expect([(await send(route, fromSchedule)).json()].flat()[0]).not.toHaveProperty('told');
  });

  it('says so before any other reason: closed meanwhile, or a pick that does not fit', async () => {
    waits(false);
    h.lessons.get.mockResolvedValue(lessonRow({ status: 'rescheduled' }));
    expect((await send('cancel', DECISIONS[2][2])).json().code).toBe('leave_decided');
    picked('male');
    expect((await send('reschedule', STAND_IN)).json().code).toBe('leave_decided');
  });

  it.each(DECISIONS)('%s: its hour was corrected meanwhile, 409', async (_what, route, body) => {
    waits(true);
    h.lessons.get.mockResolvedValue(lessonRow({ starts_at: '2026-10-04T16:00:00+00:00' }));
    const res = await send(route, { ...body, expectedStartsAt: SAME });
    expect([res.statusCode, res.json().code]).toEqual([409, 'stale_time']);
    expect(h.writer.apply).not.toHaveBeenCalled();
    expect(h.notices.lesson).not.toHaveBeenCalled();
    // An app that names no hour is served as before.
    expect((await send(route, body)).statusCode).toBe(200);
  });

  it('a cancel that names the hour the lesson has, in any spelling, is written', async () => {
    waits(true);
    const expectedStartsAt = '2026-10-04T16:00:00+02:00';
    expect((await send('cancel', { ...DECISIONS[2][2], expectedStartsAt })).statusCode).toBe(200);
    expect(h.writer.apply).toHaveBeenCalledOnce();
  });

  it('cannot end the series: 400, nothing written', async () => {
    waits(true);
    const res = await send('cancel', { ...DECISIONS[2][2], scope: 'rule' });
    expect(res.statusCode).toBe(400);
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it.each(DECISIONS)('%s from the schedule names no leave: free', async (_what, route, body) => {
    const asked = waits(false);
    const { timeOffId: _leave, ...fromSchedule } = body;
    expect((await send(route, fromSchedule)).statusCode).toBe(200);
    expect(asked).not.toHaveBeenCalled();
    expect(h.writer.apply.mock.calls[0]?.[0]).not.toHaveProperty('waiting_in_leave');
  });

  it.each(DECISIONS)('the part off: %s goes as before', async (_what, route, body) => {
    const asked = waits(false);
    h.settings.all.mockResolvedValue({ ...SETTING_DEFAULTS });
    const res = await send(route, body);
    expect(res.statusCode).toBe(200);
    expect([res.json()].flat()[0]).not.toHaveProperty('told');
    expect(asked).not.toHaveBeenCalled();
    expect(h.writer.apply.mock.calls[0]?.[0]).not.toHaveProperty('waiting_in_leave');
  });
});

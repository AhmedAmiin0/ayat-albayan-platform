import type { Gender } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { conflict } from '@/common/http/errors';
import {
  LESSON_ID,
  lessonRow,
  OTHER_TEACHER_ID,
  STUDENT_ID,
  TEACHER_ID,
} from '@/modules/teaching/lessons/lessons.fakes';
import { TeacherFit } from '@/modules/people/teachers';
import {
  aFitNobodyChose,
  aManForAGirl,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { AskedLessonsRepo } from '@/modules/teaching/lessons/reschedule/stand-in/asked';
import { askedLesson } from '@/modules/teaching/lessons/reschedule/stand-in/asked/asked-lesson.mapper';
import { StandInTeachersRepo } from '@/modules/teaching/lessons/reschedule/stand-in/teachers';
import { lessonsApp } from '@/modules/teaching/lessons/test-app';
import { aLessonRow } from './asked-lesson.builder';

type Harness = Awaited<ReturnType<typeof lessonsApp>>;

const SAME_HOUR = {
  scope: 'one',
  startsAt: '2026-10-04T17:00:00+03:00',
  teacherId: OTHER_TEACHER_ID,
};
const url = `/lessons/${LESSON_ID}/reschedule`;

describe('POST /lessons/:id/reschedule to another teacher, the leave lessons part on', () => {
  let h: Harness;
  beforeAll(async () => {
    h = await lessonsApp();
  });
  afterAll(() => h.app.close());
  beforeEach(() => {
    h.reset();
    onlyWomen(false);
    vi.useFakeTimers({ now: new Date('2026-10-02T10:00:00Z'), toFake: ['Date'] });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** The academy's rule for girls; the teacher of the request is a man as far as it knows. */
  const onlyWomen = (on: boolean) => {
    const rule = aManForAGirl(OTHER_TEACHER_ID, [STUDENT_ID], on ? undefined : aFitNobodyChose);
    const fit = h.app.get(TeacherFit, { strict: false });
    vi.spyOn(fit, 'assertPair').mockImplementation((pair) => rule.assertPair(pair));
  };
  const give = (gender: Gender, over: object = {}, is_test = false) => {
    h.teachers.get.mockResolvedValue({ id: OTHER_TEACHER_ID, meeting_link: null });
    const picked = { id: OTHER_TEACHER_ID, gender, status: 'active' as const, is_test };
    vi.spyOn(h.app.get(StandInTeachersRepo, { strict: false }), 'picked').mockResolvedValue(picked);
    return h.call({ method: 'POST', url, body: { ...SAME_HOUR, ...over } });
  };
  const lessons = () => vi.spyOn(h.app.get(AskedLessonsRepo, { strict: false }), 'one');
  const partOn = (row = aLessonRow().build()) => {
    const on = { ...SETTING_DEFAULTS, hr_enabled: true, hr_leave_lessons_enabled: true };
    h.settings.all.mockResolvedValue(on);
    return lessons().mockResolvedValue(askedLesson(row));
  };

  it('a woman for a girl: 200, and the new row says whose lesson it is', async () => {
    partOn();
    expect((await give('female')).statusCode).toBe(200);
    const made = h.writer.apply.mock.calls[0]?.[0].lessons[0];
    expect(made).toMatchObject({ teacher_id: OTHER_TEACHER_ID, stand_in_for: TEACHER_ID });
  });

  it('a man for a girl: 409 gender_rule and nothing is written', async () => {
    partOn();
    const res = await give('male');
    expect([res.statusCode, res.json().code]).toEqual([409, 'gender_rule']);
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it('a test account for a real student: 409 test_account and nothing is written', async () => {
    partOn();
    const res = await give('female', {}, true);
    expect([res.statusCode, res.json().code]).toEqual([409, 'test_account']);
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it('a crafted request gets no further: capitals in the id, a reason, an override', async () => {
    partOn();
    const crafted = { reason: 'x', override: { reason: 'x' } };
    const res = await give('male', { ...crafted, teacherId: OTHER_TEACHER_ID.toUpperCase() });
    expect([res.statusCode, res.json().code]).toEqual([409, 'gender_rule']);
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it('a lesson another person decided first: 409 invalid_transition, not a reason to retry', async () => {
    partOn(aLessonRow().status('rescheduled').build());
    h.lessons.get.mockResolvedValue(lessonRow({ status: 'rescheduled' }));
    const res = await give('female');
    expect(res.json()).toMatchObject({ code: 'invalid_transition', from: 'rescheduled' });
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it('decided by two at the same moment: the second one reads the same answer', async () => {
    partOn();
    h.writer.apply.mockRejectedValue(conflict('invalid_transition'));
    const res = await give('female');
    expect([res.statusCode, res.json().code]).toEqual([409, 'invalid_transition']);
  });

  it('the part off: the same request moves the lesson as before and no rule is asked', async () => {
    const asked = lessons();
    expect((await give('male')).statusCode).toBe(200);
    expect(asked).not.toHaveBeenCalled();
    expect(h.writer.apply.mock.calls[0]?.[0].lessons[0]).not.toHaveProperty('stand_in_for');
  });

  it('the part off and only women teach girls: a man is still refused', async () => {
    onlyWomen(true);
    const res = await give('male');
    expect([res.statusCode, res.json().code]).toEqual([409, 'gender_rule']);
    expect(h.writer.apply).not.toHaveBeenCalled();
  });

  it('/lessons/in-leave is its own route beside /lessons/:id, not a lesson called «in-leave»', async () => {
    const res = await h.call({ method: 'GET', url: '/lessons/in-leave' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'hr_part_off']);
  });
});

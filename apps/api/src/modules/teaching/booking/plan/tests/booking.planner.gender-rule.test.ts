import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  aFit,
  aFitNobodyChose,
  aManForAGirl,
  aStudentFile,
  REFUSED,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import {
  bookingRequest,
  fakePlanner,
  IDS,
  leadRequest,
  NOW,
} from '@/modules/teaching/booking/booking.fakes';

const booking = () => bookingRequest();
const newChild = (gender?: string) =>
  leadRequest({ newStudent: { name: 'Reem', tz: 'Asia/Riyadh', gender } });
const planner = (fit: ReturnType<typeof aFit>) => fakePlanner({}, fit).planner;

describe('a booking never brings a man and a girl together (R-OPEN)', () => {
  beforeEach(() => vi.useFakeTimers({ now: NOW, toFake: ['Date'] }));
  afterEach(() => vi.useRealTimers());

  it('refuses the plan and its check before anything is written', async () => {
    const { planner: one, busy } = fakePlanner({}, aManForAGirl(IDS.teacher, [IDS.s2]));
    await expect(one.prepare(booking())).rejects.toMatchObject(REFUSED);
    await expect(one.conflicts(booking())).rejects.toMatchObject(REFUSED);
    expect(busy.teacherLessons).not.toHaveBeenCalled();
  });

  it('refuses a girl who has no file yet, and lets a child without a gender through', async () => {
    const man = planner(aManForAGirl(IDS.teacher));
    await expect(man.prepare(newChild('female'))).rejects.toMatchObject(REFUSED);
    await expect(man.prepare(newChild('male'))).resolves.toBeDefined();
    await expect(man.prepare(newChild())).resolves.toBeDefined();
  });

  it('books him while nobody turned the rule on, for a girl on file and for a new one', async () => {
    const onFile = planner(aManForAGirl(IDS.teacher, [IDS.s2], aFitNobodyChose));
    await expect(onFile.prepare(booking())).resolves.toBeDefined();
    await expect(onFile.conflicts(booking())).resolves.toEqual([]);
    await expect(onFile.prepare(newChild('female'))).resolves.toBeDefined();
  });

  it('asks nothing about the teacher of a plan that was asked before its payment', async () => {
    const man = planner(aManForAGirl(IDS.teacher, [IDS.s2]));
    await expect(man.prepare(booking(), { isTeacherSettled: true })).resolves.toBeDefined();
    await expect(man.conflicts(booking(), { isTeacherSettled: true })).resolves.toEqual([]);
  });

  it('lets the man who teaches her already go on', async () => {
    const students = [IDS.s1, IDS.s2].map((id) => aStudentFile({ id, teacher_id: IDS.teacher }));
    const his = aFit({ teachers: { [IDS.teacher]: 'male' }, students });
    await expect(planner(his).prepare(booking())).resolves.toBeDefined();
  });
});

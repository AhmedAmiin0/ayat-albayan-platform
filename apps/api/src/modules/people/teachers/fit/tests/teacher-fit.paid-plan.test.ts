import { expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { aFit, MAN, WOMAN } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { TeacherFitRepo } from '@/modules/people/teachers/fit/teacher-fit.repo';

const MAN_ID = 'd0000000-0000-4000-8000-000000000001';

it('the teachers of plans that are paid and have no course yet; a broken plan names nobody', async () => {
  const plans = [{ draft: { request: { teacherId: MAN_ID } } }, { draft: { request: {} } }];
  const { db, calls, trips } = fakeDb({ subscriptions: [{ data: plans }] });
  const repo = new TeacherFitRepo(db);
  expect(await repo.paidPlanTeachers({ studentId: 'girl' })).toEqual([]);
  expect(await repo.paidPlanTeachers({ isToBook: true })).toEqual([]);
  expect(trips).toEqual([]);
  expect(await repo.paidPlanTeachers({ studentId: 'girl', isToBook: true })).toEqual([MAN_ID]);
  expect(calls.filter((c) => c.method !== 'select').map((c) => [c.method, ...c.args])).toEqual([
    ['eq', 'student_id', 'girl'],
    ['eq', 'status', 'active'],
    ['is', 'rules', null],
  ]);
});

it('a booking also lists the man of her paid plan; no other list does, and no stranger', async () => {
  const fit = aFit({ paidPlans: { girl: [MAN] } });
  const teachers = [
    { id: MAN, gender: 'male' as const },
    { id: 'stranger', gender: 'male' as const },
    { id: WOMAN, gender: 'female' as const },
  ];
  const ids = async (who: Parameters<typeof fit.choices>[1]) =>
    (await fit.choices(teachers, who)).map((t) => t.id);
  expect(await ids({ studentId: 'girl', isToBook: true })).toEqual([MAN, WOMAN]);
  expect(await ids({ studentId: 'girl' })).toEqual([WOMAN]);
  expect(await ids({ studentGender: 'female', isToBook: true })).toEqual([WOMAN]);
});

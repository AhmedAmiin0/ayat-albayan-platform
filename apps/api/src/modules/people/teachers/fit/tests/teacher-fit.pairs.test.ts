import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { GirlsWithManRepo } from '@/modules/people/teachers/fit/girls-with-man.repo';
import { TeacherFitRepo } from '@/modules/people/teachers/fit/teacher-fit.repo';
import { TeacherFit } from '@/modules/people/teachers/fit/teacher-fit.service';
import {
  aFit,
  aStudentFile,
  MAN,
  REFUSED,
  watchedRule,
  WOMAN,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';

const OTHER_MAN = 'other-man';
const teachers = { [MAN]: 'male', [WOMAN]: 'female', [OTHER_MAN]: 'male' } as const;
const boy = aStudentFile({ id: 'boy', gender: 'male' });
const link = (student_id: string, teacher_id: string) => ({ student_id, by: { teacher_id } });

/** The check over recorded queries: what it asks the database, and how often. */
function overDb(results: Record<string, FakeResult[]>) {
  const fake = fakeDb(results);
  const { settings, forSave } = watchedRule();
  const { db } = fake;
  const fit = new TeacherFit(new TeacherFitRepo(db), new GirlsWithManRepo(db), settings);
  const asked = (table: string, method: string) =>
    fake.calls.filter((c) => c.table === table && c.method === method).map((c) => c.args);
  return { ...fake, fit, forSave, asked };
}

describe('TeacherFit.assertPairs: one check for all teachers and students of a save', () => {
  it('refuses the save when one of its teachers is a man who is new to a girl', async () => {
    const fit = aFit({ teachers });
    const save = fit.assertPairs({ teacherIds: [WOMAN, OTHER_MAN], studentIds: ['girl'] });
    await expect(save).rejects.toMatchObject(REFUSED);
  });

  it('lets a woman and the man who teaches her today go on together', async () => {
    const fit = aFit({ teachers, planned: { girl: [MAN] } });
    await fit.assertPairs({ teacherIds: [WOMAN, MAN], studentIds: ['girl'] });
  });

  it('refuses the second man when only the first is hers', async () => {
    const fit = aFit({ teachers, students: [aStudentFile({ teacher_id: MAN })] });
    const save = fit.assertPairs({ teacherIds: [MAN, OTHER_MAN], studentIds: ['girl'] });
    await expect(save).rejects.toMatchObject(REFUSED);
  });

  it.each([
    ['a woman and a girl', 'female', 'female'],
    ['a man and a boy', 'male', 'male'],
    ['a man and a student without a gender', 'male', null],
  ])('ends after the two files for %s', async (_who, gender, student) => {
    const { fit, trips, forSave } = overDb({
      teachers: [{ data: [{ id: 't', gender }] }],
      students: [{ data: [aStudentFile({ gender: student as never })] }],
    });
    await fit.assertPairs({ teacherIds: ['t'], studentIds: ['girl'] });
    expect(trips.toSorted()).toEqual(['students', 'teachers']);
    expect(forSave).not.toHaveBeenCalled();
  });

  it('reads each table once, and the pairs of today only for the men and the girls', async () => {
    const { fit, trips, asked, forSave } = overDb({
      teachers: [{ data: Object.entries(teachers).map(([id, gender]) => ({ id, gender })) }],
      students: [{ data: [boy, aStudentFile()] }],
      schedule_rule_students: [{ data: [link('girl', MAN)] }],
      lesson_students: [{ data: [link('girl', OTHER_MAN)] }],
    });
    const teacherIds = [MAN, WOMAN, OTHER_MAN];
    await fit.assertPairs({ teacherIds, studentIds: ['boy', 'girl'] });
    expect(trips.toSorted()).toEqual([
      ...['lesson_students', 'schedule_rule_students', 'students', 'teachers'],
    ]);
    expect(asked('teachers', 'in')).toEqual([['id', teacherIds]]);
    for (const table of ['schedule_rule_students', 'lesson_students']) {
      expect(asked(table, 'in')).toContainEqual(['student_id', ['girl']]);
      expect(asked(table, 'in')).toContainEqual(['by.teacher_id', [MAN, OTHER_MAN]]);
    }
    expect(forSave).not.toHaveBeenCalled();
  });

  it('refuses a man for a girl without a file, whom nobody can teach yet', async () => {
    const { fit, trips, forSave } = overDb({ teachers: [{ data: [{ id: MAN, gender: 'male' }] }] });
    const save = fit.assertPairs({ teacherIds: [MAN], newStudents: ['male', 'female'] });
    await expect(save).rejects.toMatchObject(REFUSED);
    expect(trips).toEqual(['teachers']);
    expect(forSave).toHaveBeenCalledTimes(1);
  });
});

import { describe, expect, it } from 'vitest';
import {
  aStudentFile,
  fitOver,
  fitRepo,
  MAN,
  WOMAN,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';

const REFUSED = { response: { code: 'gender_rule' }, status: 409 };
const boy = aStudentFile({ id: 'boy', gender: 'male' });
const unknown = aStudentFile({ id: 'unknown', gender: null });
const pair = (teacherId: string, ...studentIds: string[]) => ({ teacherId, studentIds });

describe('TeacherFit.assertPair', () => {
  it('refuses a new pair of a man and a girl', async () => {
    const { repo } = fitRepo();
    await expect(fitOver(repo).assertPair(pair(MAN, 'girl'))).rejects.toMatchObject(REFUSED);
  });

  it('refuses the whole group when one of its students is a girl', async () => {
    const { repo } = fitRepo({ students: [boy, aStudentFile()] });
    const fit = fitOver(repo);
    await expect(fit.assertPair(pair(MAN, 'boy', 'girl'))).rejects.toMatchObject(REFUSED);
  });

  it('refuses a man for a girl who has no file yet', async () => {
    const { repo } = fitRepo();
    const ask = { teacherId: MAN, newStudents: ['female' as const] };
    await expect(fitOver(repo).assertPair(ask)).rejects.toMatchObject(REFUSED);
  });

  it('lets every other pair through and does not even read the setting', async () => {
    const { repo, rule } = fitRepo({ students: [boy, unknown, aStudentFile()] });
    const fit = fitOver(repo);
    await fit.assertPair(pair(MAN, 'boy', 'unknown'));
    await fit.assertPair(pair(WOMAN, 'boy', 'girl'));
    await fit.assertPair({ teacherId: MAN, newStudents: ['male', null, undefined] });
    await fit.assertPair({ teacherId: WOMAN, newStudents: ['female'] });
    expect(rule).not.toHaveBeenCalled();
  });

  it('lets the man go on who teaches her today: in her file, or in a rule or lesson', async () => {
    const inFile = fitRepo({ students: [aStudentFile({ teacher_id: MAN })] });
    await fitOver(inFile.repo).assertPair(pair(MAN, 'girl'));
    const planned = fitRepo({ planned: { girl: [MAN] } });
    await fitOver(planned.repo).assertPair(pair(MAN, 'girl'));
  });

  it('does not take the man of one girl for the man of her sister', async () => {
    const students = [aStudentFile({ teacher_id: MAN }), aStudentFile({ id: 'sister' })];
    const { repo } = fitRepo({ students, planned: { girl: [MAN] } });
    const fit = fitOver(repo);
    await expect(fit.assertPair(pair(MAN, 'girl', 'sister'))).rejects.toMatchObject(REFUSED);
  });

  it('does not take another man of hers for this one', async () => {
    const { repo } = fitRepo({
      teachers: { [MAN]: 'male', other: 'male' },
      students: [aStudentFile({ teacher_id: 'other' })],
      planned: { girl: ['other'] },
    });
    await expect(fitOver(repo).assertPair(pair(MAN, 'girl'))).rejects.toMatchObject(REFUSED);
  });

  it('refuses nothing while the rule is off', async () => {
    const { repo } = fitRepo({ ruleOn: false });
    await expect(fitOver(repo).assertPair(pair(MAN, 'girl'))).resolves.toBeUndefined();
  });

  it('leaves an unknown teacher to the save itself', async () => {
    const { repo } = fitRepo();
    await expect(fitOver(repo).assertPair(pair('nobody', 'girl'))).resolves.toBeUndefined();
  });
});

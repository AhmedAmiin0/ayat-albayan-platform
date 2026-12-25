import { describe, expect, it } from 'vitest';
import {
  aStudentFile,
  fitOver,
  fitRepo,
  MAN,
  WOMAN,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';

const REFUSED = { response: { code: 'gender_rule' }, status: 409 };
const planned = { girl: [MAN] };

describe('TeacherFit.assertFile: a change in the student file', () => {
  it('refuses a new man for a girl and lets a woman through', async () => {
    const before = aStudentFile({ teacher_id: WOMAN });
    const fit = fitOver(fitRepo({ students: [before] }).repo);
    await expect(fit.assertFile({ before, change: { teacher_id: MAN } })).rejects.toMatchObject(
      REFUSED,
    );
    await fit.assertFile({ before, change: { teacher_id: 'other-woman' } });
    await fit.assertFile({ before, change: { teacher_id: null } });
  });

  it('reads nothing when neither field changes, also for a girl who has a man', async () => {
    const before = aStudentFile({ teacher_id: MAN });
    const { repo, rule } = fitRepo({ students: [before], planned });
    const fit = fitOver(repo);
    await fit.assertFile({ before, change: {} });
    await fit.assertFile({ before, change: { teacher_id: MAN, gender: 'female' } });
    expect(rule).not.toHaveBeenCalled();
  });

  it('refuses to make her a girl while a man stands in her file', async () => {
    for (const gender of [null, 'male'] as const) {
      const before = aStudentFile({ gender, teacher_id: MAN });
      const fit = fitOver(fitRepo({ students: [before] }).repo);
      await expect(fit.assertFile({ before, change: { gender: 'female' } })).rejects.toMatchObject(
        REFUSED,
      );
    }
  });

  it('refuses it too while a man has a rule or a lesson ahead with her', async () => {
    const before = aStudentFile({ gender: null, teacher_id: WOMAN });
    const fit = fitOver(fitRepo({ students: [before], planned }).repo);
    await expect(fit.assertFile({ before, change: { gender: 'female' } })).rejects.toMatchObject(
      REFUSED,
    );
  });

  it('lets both change together when the new teacher is a woman and no man is ahead', async () => {
    const before = aStudentFile({ gender: null, teacher_id: MAN });
    const fit = fitOver(fitRepo({ students: [before] }).repo);
    await fit.assertFile({ before, change: { gender: 'female', teacher_id: WOMAN } });
  });

  it('lets a man in when the same save says that the student is a boy', async () => {
    const before = aStudentFile();
    const fit = fitOver(fitRepo().repo);
    await fit.assertFile({ before, change: { gender: 'male', teacher_id: MAN } });
  });

  it('refuses a new man in the save that also clears what the file says of her', async () => {
    const before = aStudentFile({ teacher_id: WOMAN });
    const fit = fitOver(fitRepo({ students: [before] }).repo);
    const change = { gender: null, teacher_id: MAN };
    await expect(fit.assertFile({ before, change })).rejects.toMatchObject(REFUSED);
  });

  it('refuses nothing while the rule is off', async () => {
    const before = aStudentFile({ gender: null, teacher_id: MAN });
    const fit = fitOver(fitRepo({ ruleOn: false, students: [before], planned }).repo);
    await fit.assertFile({ before, change: { gender: 'female' } });
  });
});

describe('TeacherFit.assertTeacherGender', () => {
  const taught = fitRepo({
    teachers: { t: 'female' },
    students: [aStudentFile({ teacher_id: 't' })],
  });

  it('refuses to make a teacher of girls a man', async () => {
    const fit = fitOver(taught.repo);
    await expect(fit.assertTeacherGender('t', 'male')).rejects.toMatchObject(REFUSED);
  });

  it('lets a man stay a man, a woman a woman, and a teacher without girls change', async () => {
    const man = fitRepo({ students: [aStudentFile({ teacher_id: MAN })] });
    await fitOver(man.repo).assertTeacherGender(MAN, 'male');
    const fit = fitOver(taught.repo);
    await fit.assertTeacherGender('t', 'female');
    await fit.assertTeacherGender('t', undefined);
    await fitOver(fitRepo().repo).assertTeacherGender(WOMAN, 'male');
  });
});

describe('TeacherFit.assertMerge: the lessons of the second file move to the first', () => {
  const merge = (second: Parameters<typeof aStudentFile>[0], over = {}) => {
    const students = [aStudentFile(), aStudentFile({ id: 'second', ...second })];
    const his = { second: [MAN] };
    const { repo } = fitRepo({ students, planned: his, ...over });
    return fitOver(repo).assertMerge({ keptId: 'girl', mergedId: 'second' });
  };

  it('refuses a man she gets because the second file named no girl', async () => {
    await expect(merge({ gender: null })).rejects.toMatchObject(REFUSED);
    await expect(merge({ gender: 'male' })).rejects.toMatchObject(REFUSED);
  });

  it('keeps a pair she already had in the second file', async () => {
    await expect(merge({ gender: 'female' })).resolves.toBeUndefined();
  });

  it('keeps a man who teaches her in both files', async () => {
    const students = [
      aStudentFile({ teacher_id: MAN }),
      aStudentFile({ id: 'second', gender: null }),
    ];
    await expect(merge({}, { students })).resolves.toBeUndefined();
  });

  it('a kept file without a gender becomes hers: her own man stays, a new one is refused', async () => {
    const second = aStudentFile({ id: 'second' });
    const kept = aStudentFile({ gender: null });
    await expect(merge({}, { students: [kept, second] })).resolves.toBeUndefined();
    const inFile = { students: [{ ...kept, teacher_id: MAN }, second], planned: {} };
    await expect(merge({}, inFile)).rejects.toMatchObject(REFUSED);
    const booked = { students: [kept, second], planned: { girl: [MAN] } };
    await expect(merge({}, booked)).rejects.toMatchObject(REFUSED);
  });

  it('lets a man in when the kept file is a boy, or when neither file names a gender', async () => {
    const files = (gender: 'male' | null) => [
      aStudentFile({ gender, teacher_id: MAN }),
      aStudentFile({ id: 'second', gender: null }),
    ];
    await expect(merge({}, { students: files('male') })).resolves.toBeUndefined();
    await expect(merge({}, { students: files(null) })).resolves.toBeUndefined();
  });

  it('does not count the teacher in the second file, who does not move', async () => {
    await expect(
      merge({ gender: null, teacher_id: MAN }, { planned: {} }),
    ).resolves.toBeUndefined();
  });
});

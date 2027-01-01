import { describe, expect, it } from 'vitest';
import {
  aFit,
  aStudentFile,
  MAN,
  watchedFit,
  WOMAN,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';

const REFUSED = { response: { code: 'gender_rule' }, status: 409 };
const planned = { girl: [MAN] };

describe('TeacherFit.assertFile: a change in the student file', () => {
  it('refuses a new man for a girl and lets a woman through', async () => {
    const before = aStudentFile({ teacher_id: WOMAN });
    const fit = aFit({ students: [before] });
    await expect(fit.assertFile({ before, change: { teacher_id: MAN } })).rejects.toMatchObject(
      REFUSED,
    );
    await fit.assertFile({ before, change: { teacher_id: 'other-woman' } });
    await fit.assertFile({ before, change: { teacher_id: null } });
  });

  it('reads nothing when neither field changes, also for a girl who has a man', async () => {
    const before = aStudentFile({ teacher_id: MAN });
    const { fit, forSave } = watchedFit({ students: [before], planned });
    await fit.assertFile({ before, change: {} });
    await fit.assertFile({ before, change: { teacher_id: MAN, gender: 'female' } });
    expect(forSave).not.toHaveBeenCalled();
  });

  it('names her a girl where the file said nothing: the man who teaches her today stays', async () => {
    const change = { gender: 'female' as const };
    const inFile = aStudentFile({ gender: null, teacher_id: MAN });
    await aFit({ students: [inFile] }).assertFile({ before: inFile, change });
    const ahead = aStudentFile({ gender: null, teacher_id: WOMAN });
    await aFit({ students: [ahead], planned }).assertFile({ before: ahead, change });
    const other = { ...change, teacher_id: WOMAN };
    await aFit({ students: [inFile], planned }).assertFile({ before: inFile, change: other });
  });

  it('refuses it in the save that brings a new man', async () => {
    const change = { gender: 'female' as const, teacher_id: 'new-man' };
    const teachers = { [MAN]: 'male', 'new-man': 'male' } as const;
    for (const teacher_id of [null, MAN]) {
      const before = aStudentFile({ gender: null, teacher_id });
      const fit = aFit({ teachers, students: [before], planned });
      const refused = { response: { code: 'gender_rule', man_in: 'file' } };
      await expect(fit.assertFile({ before, change })).rejects.toMatchObject(refused);
    }
  });

  it('lets the man of her lessons ahead stand in the file that names her a girl', async () => {
    const before = aStudentFile({ gender: null, teacher_id: null });
    const change = { gender: 'female' as const, teacher_id: MAN };
    await aFit({ students: [before], planned }).assertFile({ before, change });
  });

  it('refuses to turn a boy into a girl while a man teaches him, in the file or ahead', async () => {
    const change = { gender: 'female' as const };
    const inFile = aStudentFile({ gender: 'male', teacher_id: MAN });
    const ahead = aStudentFile({ gender: 'male', teacher_id: WOMAN });
    const saves = [
      aFit({ students: [inFile] }).assertFile({ before: inFile, change }),
      aFit({ students: [ahead], planned }).assertFile({ before: ahead, change }),
    ];
    for (const save of saves) await expect(save).rejects.toMatchObject(REFUSED);
  });

  it('lets both change together when the new teacher is a woman and no man is ahead', async () => {
    const before = aStudentFile({ gender: null, teacher_id: MAN });
    const fit = aFit({ students: [before] });
    await fit.assertFile({ before, change: { gender: 'female', teacher_id: WOMAN } });
  });

  it('lets a man in when the same save says that the student is a boy', async () => {
    const before = aStudentFile();
    const fit = aFit();
    await fit.assertFile({ before, change: { gender: 'male', teacher_id: MAN } });
  });

  it('refuses a new man in the save that also clears what the file says of her', async () => {
    const before = aStudentFile({ teacher_id: WOMAN });
    const fit = aFit({ students: [before] });
    const change = { gender: null, teacher_id: MAN };
    await expect(fit.assertFile({ before, change })).rejects.toMatchObject(REFUSED);
  });

  it('refuses nothing while the rule is off', async () => {
    const before = aStudentFile({ gender: null, teacher_id: MAN });
    const fit = aFit({ ruleOn: false, students: [before], planned });
    await fit.assertFile({ before, change: { gender: 'female' } });
  });
});

describe('TeacherFit.assertTeacherGender', () => {
  const taught = aFit({
    teachers: { t: 'female' },
    students: [aStudentFile({ teacher_id: 't' })],
  });

  it('refuses to make a teacher of girls a man', async () => {
    await expect(taught.assertTeacherGender('t', 'male')).rejects.toMatchObject(REFUSED);
  });

  it('lets a man stay a man, a woman a woman, and a teacher without girls change', async () => {
    const man = aFit({ students: [aStudentFile({ teacher_id: MAN })] });
    await man.assertTeacherGender(MAN, 'male');
    await taught.assertTeacherGender('t', 'female');
    await taught.assertTeacherGender('t', undefined);
    await aFit().assertTeacherGender(WOMAN, 'male');
  });
});

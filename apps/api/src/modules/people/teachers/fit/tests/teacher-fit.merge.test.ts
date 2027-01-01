import { describe, expect, it } from 'vitest';
import {
  aFit,
  aStudentFile,
  MAN,
  REFUSED,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';

describe('TeacherFit.assertMerge: the lessons of the second file move to the first', () => {
  const merge = (second: Parameters<typeof aStudentFile>[0], over = {}) => {
    const students = [aStudentFile(), aStudentFile({ id: 'second', ...second })];
    const his = { second: [MAN] };
    const fit = aFit({ students, planned: his, ...over });
    return fit.assertMerge({ keptId: 'girl', mergedId: 'second' });
  };

  it('refuses a man she gets because the second file named no girl', async () => {
    const inLessons = { ...REFUSED, response: { code: 'gender_rule', man_in: 'lessons' } };
    await expect(merge({ gender: null })).rejects.toMatchObject(inLessons);
    await expect(merge({ gender: 'male' })).rejects.toMatchObject(inLessons);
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
    const refused = { ...REFUSED, response: { code: 'gender_rule', man_in: 'file' } };
    await expect(merge({}, inFile)).rejects.toMatchObject(refused);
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

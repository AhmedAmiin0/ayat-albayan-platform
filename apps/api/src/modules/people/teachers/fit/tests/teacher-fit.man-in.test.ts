import { genderRefusalSchema } from '@ab/settings';
import { HttpException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  aFit,
  aStudentFile,
  MAN,
  WOMAN,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { FileChange } from '@/modules/people/teachers/fit/teacher-fit.types';

/** The body of a refusal as the client reads it. */
const bodyOf = async (save: Promise<unknown>): Promise<unknown> => {
  const error: unknown = await save.then(
    () => null,
    (e: unknown) => e,
  );
  return error instanceof HttpException ? error.getResponse() : error;
};

const manIn = async (
  teacher_id: string | null,
  change: FileChange['change'],
  men: readonly string[] = [],
) => {
  const before = aStudentFile({ gender: null, teacher_id });
  const fit = aFit({ students: [before], planned: { girl: men } });
  return genderRefusalSchema.parse(await bodyOf(fit.assertFile({ before, change }))).man_in;
};
const girl = { gender: 'female' } as const;

describe('a refused change of a student’s file says where the man stands', () => {
  it('in the file, also when he has lessons ahead with her as well', async () => {
    expect(await manIn(MAN, girl)).toBe('file');
    expect(await manIn(MAN, girl, [MAN])).toBe('file');
    expect(await manIn(WOMAN, { ...girl, teacher_id: MAN })).toBe('file');
  });

  it('in the lessons, when the file names a woman or nobody', async () => {
    expect(await manIn(WOMAN, girl, [MAN])).toBe('lessons');
    expect(await manIn(null, girl, [MAN])).toBe('lessons');
  });

  it('in the lessons, when the same save already chooses a woman', async () => {
    expect(await manIn(MAN, { ...girl, teacher_id: WOMAN }, [MAN])).toBe('lessons');
    expect(await manIn(MAN, { ...girl, teacher_id: null }, [MAN])).toBe('lessons');
  });

  it('in the file, when a girl gets a new man beside the one she keeps in her lessons', async () => {
    const before = aStudentFile({ teacher_id: WOMAN });
    const teachers = { [MAN]: 'male', [WOMAN]: 'female', hers: 'male' } as const;
    const fit = aFit({ teachers, students: [before], planned: { girl: ['hers'] } });
    const save = fit.assertFile({ before, change: { teacher_id: MAN } });
    expect(await bodyOf(save)).toMatchObject({ code: 'gender_rule', man_in: 'file' });
  });

  it('and no other refusal says it', async () => {
    const plain = { code: 'gender_rule', message: 'gender_rule' };
    const students = [aStudentFile({ teacher_id: WOMAN }), aStudentFile({ id: 'b', gender: null })];
    const fit = aFit({ students, planned: { b: [MAN] } });
    const saves = [
      fit.assertPair({ teacherId: MAN, studentIds: ['girl'] }),
      fit.assertPairs({ teacherIds: [MAN], newStudents: ['female'] }),
      fit.assertTeacherGender(WOMAN, 'male'),
      fit.assertMerge({ keptId: 'girl', mergedId: 'b' }),
    ];
    expect(await Promise.all(saves.map(bodyOf))).toEqual(saves.map(() => plain));
  });
});

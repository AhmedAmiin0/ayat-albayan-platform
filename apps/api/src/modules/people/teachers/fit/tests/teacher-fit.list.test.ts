import type { ListedTeacher } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import {
  aStudentFile,
  MAN,
  watchedFit,
  WOMAN,
  type FitWorld,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import type { TeacherFit } from '@/modules/people/teachers/fit/teacher-fit.service';

const OTHER_MAN = 'other-man';
const TEACHERS: ListedTeacher[] = [
  { id: MAN, gender: 'male' },
  { id: WOMAN, gender: 'female' },
  { id: OTHER_MAN, gender: 'male' },
];

const listFor = async (who: Parameters<TeacherFit['choices']>[1], world: FitWorld = {}) => {
  const { fit, forList, forSave } = watchedFit(world);
  const found = await fit.choices(TEACHERS, who);
  return { ids: found.map((t) => t.id), found, forList, forSave };
};
const everybody = TEACHERS.map((t) => t.id);

describe('a list of teachers for one student (R-OPEN)', () => {
  it('for a girl names only women', async () => {
    expect((await listFor({ studentId: 'girl' })).ids).toEqual([WOMAN]);
    expect((await listFor({ studentGender: 'female' })).ids).toEqual([WOMAN]);
  });

  it('for nobody, for a boy and for a file without a gender names everybody, as before', async () => {
    expect((await listFor({})).ids).toEqual(everybody);
    expect((await listFor({ studentGender: 'male' })).ids).toEqual(everybody);
    for (const gender of ['male', null] as const) {
      const students = [aStudentFile({ id: 'child', gender })];
      expect((await listFor({ studentId: 'child' }, { students })).ids).toEqual(everybody);
    }
  });

  it('keeps the man who teaches her today as the first card, and says so', async () => {
    const byFile = { students: [aStudentFile({ teacher_id: OTHER_MAN })] };
    const byPlan = { planned: { girl: [OTHER_MAN] } };
    for (const world of [byFile, byPlan]) {
      const { found } = await listFor({ studentId: 'girl' }, world);
      expect(found).toEqual([
        { id: OTHER_MAN, gender: 'male', girl_list: 'women_only', current_man: true },
        { id: WOMAN, gender: 'female', girl_list: 'women_only' },
      ]);
    }
  });

  it('with the rule off is the list as it came, also with a man who teaches her', async () => {
    for (const hers of [[], [MAN]]) {
      const world = { ruleOn: false, planned: { girl: hers } };
      expect((await listFor({ studentId: 'girl' }, world)).found).toEqual(TEACHERS);
      expect((await listFor({ studentGender: 'female' }, world)).found).toEqual(TEACHERS);
    }
  });

  it('says on each card how the list was made for a girl, and nothing for anybody else', async () => {
    const said = async (who: Parameters<typeof listFor>[0], ruleOn = true) =>
      (await listFor(who, { ruleOn })).found.map((t) => t.girl_list);
    expect(await said({ studentGender: 'female' })).toEqual(['women_only']);
    expect(await said({ studentGender: 'female' }, false)).toEqual(Array(3).fill(undefined));
    expect(await said({ studentGender: 'male' })).toEqual(Array(3).fill(undefined));
  });

  it('believes the file, not the gender beside it', async () => {
    const who = { studentId: 'girl', studentGender: 'male' } as const;
    expect((await listFor(who)).ids).toEqual([WOMAN]);
  });

  it('a file that says nothing takes the gender a form is giving it, with her man of today', async () => {
    const students = [aStudentFile({ gender: null, teacher_id: MAN })];
    const who = { studentId: 'girl', studentGender: 'female' } as const;
    expect((await listFor(who, { students })).ids).toEqual([MAN, WOMAN]);
  });

  it('reads the setting through the cache, and only for a girl', async () => {
    const girl = await listFor({ studentId: 'girl' });
    expect([girl.forSave.mock.calls.length, girl.forList.mock.calls.length]).toEqual([0, 1]);
    expect((await listFor({})).forList).not.toHaveBeenCalled();
  });
});

describe('what a list for a girl is, asked beside the list itself', () => {
  const onlyWomen = (gender: 'female' | 'male' | null, ruleOn = true) =>
    watchedFit({ ruleOn }).fit.onlyWomen(gender);

  it('drops the wish for a gender in her file only for a girl and only while the rule is on', async () => {
    expect(await onlyWomen('female')).toBe(true);
    expect(await onlyWomen('female', false)).toBe(false);
    expect([await onlyWomen('male'), await onlyWomen(null)]).toEqual([false, false]);
  });

  it('says how her teachers are listed, also when nobody would be in the list', async () => {
    const kind = (world: FitWorld) => watchedFit({ teachers: {}, ...world }).fit.listFor('girl');
    expect(await kind({})).toBe('women_only');
    expect(await kind({ ruleOn: false })).toBeNull();
  });

  it('says nothing for a boy, a student without a gender and nobody, and reads no setting', async () => {
    for (const gender of ['male', null] as const) {
      const { fit, forList } = watchedFit({ students: [aStudentFile({ gender })] });
      expect([await fit.listFor('girl'), await fit.listFor('nobody')]).toEqual([null, null]);
      expect(forList).not.toHaveBeenCalled();
    }
  });
});

describe('the girls who wait for a woman (R-OPEN-02)', () => {
  const students = [
    aStudentFile({ id: 'in-file', teacher_id: MAN }),
    aStudentFile({ id: 'in-lesson', teacher_id: WOMAN }),
    aStudentFile({ id: 'with-woman', teacher_id: WOMAN }),
    aStudentFile({ id: 'boy', gender: 'male', teacher_id: MAN }),
  ];
  const world = { students, planned: { 'in-lesson': [MAN] } };

  it('are named with their man while the rule is on, by the setting of the lists', async () => {
    const { fit, forSave } = watchedFit(world);
    expect(await fit.girlsWaiting()).toEqual([
      { id: 'in-file', code: 'AB-in-file', man: MAN },
      { id: 'in-lesson', code: 'AB-in-lesson', man: MAN },
    ]);
    expect(forSave).not.toHaveBeenCalled();
  });

  it('are nobody’s question while the rule is off: null, and no girl is read', async () => {
    const { fit, girlsWithMan } = watchedFit({ ...world, ruleOn: false });
    expect(await fit.girlsWaiting()).toBeNull();
    expect(girlsWithMan).not.toHaveBeenCalled();
  });

  it('are counted for the page of the rule whatever the rule says', async () => {
    for (const ruleOn of [true, false]) {
      expect(await watchedFit({ ...world, ruleOn }).fit.girlsWithMan()).toBe(2);
    }
  });
});

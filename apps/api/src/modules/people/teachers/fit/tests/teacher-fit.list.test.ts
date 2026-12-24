import type { ListedTeacher } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import {
  aStudentFile,
  fitRepo,
  fitSettings,
  MAN,
  WOMAN,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { TeacherFit } from '@/modules/people/teachers/fit/teacher-fit.service';

const OTHER_MAN = 'other-man';
const TEACHERS: ListedTeacher[] = [
  { id: MAN, gender: 'male' },
  { id: WOMAN, gender: 'female' },
  { id: OTHER_MAN, gender: 'male' },
];
type World = Parameters<typeof fitRepo>[0];

const listFor = async (who: Parameters<TeacherFit['choices']>[1], world: World = {}) => {
  const { repo, rule } = fitRepo(world);
  const settings = fitSettings(world.ruleOn);
  const found = await new TeacherFit(repo, settings.reader).choices(TEACHERS, who);
  return { ids: found.map((t) => t.id), found, rule, cached: settings.read };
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

  it('with the rule off: women first, then the men', async () => {
    const { ids } = await listFor({ studentId: 'girl' }, { ruleOn: false });
    expect(ids).toEqual([WOMAN, MAN, OTHER_MAN]);
  });

  it('says on each card how the list was made for a girl, and nothing for anybody else', async () => {
    const said = async (who: Parameters<typeof listFor>[0], ruleOn = true) =>
      (await listFor(who, { ruleOn })).found.map((t) => t.girl_list);
    expect(await said({ studentGender: 'female' })).toEqual(['women_only']);
    expect(await said({ studentGender: 'female' }, false)).toEqual(Array(3).fill('women_first'));
    expect(await said({ studentGender: 'male' })).toEqual(Array(3).fill(undefined));
  });

  it('believes the file, not the gender beside it', async () => {
    const who = { studentId: 'girl', studentGender: 'male' } as const;
    expect((await listFor(who)).ids).toEqual([WOMAN]);
  });

  it('reads the setting through the cache, and only for a girl', async () => {
    const girl = await listFor({ studentId: 'girl' });
    expect([girl.rule.mock.calls.length, girl.cached.mock.calls.length]).toEqual([0, 1]);
    expect((await listFor({})).cached).not.toHaveBeenCalled();
  });
});

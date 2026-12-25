import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import {
  aFit,
  aManForAGirl,
  MAN,
  REFUSED,
  WOMAN,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { SalesTeacherAssign } from '@/modules/sales/sales-money/teacher';

const TEACHERS = [
  { id: MAN, display_name_ar: 'M', gender: 'male' },
  { id: WOMAN, display_name_ar: 'W', gender: 'female' },
];

describe('the teacher of a new package (R-OPEN)', () => {
  it('names only women for a girl, everybody for nobody', async () => {
    const { db } = fakeDb({ teachers: [{ data: TEACHERS }, { data: TEACHERS }] });
    const teachers = new SalesTeacherAssign(db, aFit());
    const woman = { id: WOMAN, name: 'W', gender: 'female' };
    const hers = [{ ...woman, girl_list: 'women_only' }];
    expect(await teachers.options({ studentId: 'girl' })).toEqual(hers);
    expect(await teachers.options()).toEqual([{ id: MAN, name: 'M', gender: 'male' }, woman]);
  });

  it('refuses a man for a girl before the package is made', async () => {
    const { db } = fakeDb({ teachers: [{ data: { id: MAN } }] });
    const teachers = new SalesTeacherAssign(db, aManForAGirl(MAN, ['girl']));
    const pick = teachers.ensure({ studentId: 'girl', teacherId: MAN });
    await expect(pick).rejects.toMatchObject(REFUSED);
  });
});

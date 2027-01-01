import type { StudentListQuery } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import {
  aStudentFile,
  MAN,
  watchedFit,
  WOMAN,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { StudentsSettings } from '@/modules/people/students/students.settings';
import { listRow } from '@/modules/people/students/testing/students.rows';
import { StudentReadsRepo } from '@/modules/people/students/reads/student-reads.repo';
import { StudentReads } from '@/modules/people/students/reads/student-reads.service';

const LIST = 'v_student_list';
const ALL: StudentListQuery = { search: '', page: 1, pageSize: 20, status: undefined };
const NEEDED: StudentListQuery = { ...ALL, woman: 'needed' };
const girls = [
  aStudentFile({ id: 'reem', teacher_id: MAN }),
  aStudentFile({ id: 'huda', teacher_id: WOMAN }),
  aStudentFile({ id: 'mona', teacher_id: WOMAN }),
];

interface World {
  ruleOn?: boolean;
  students?: typeof girls;
  listed?: readonly string[];
}

function reads({ ruleOn = true, students = girls, listed = [] }: World = {}) {
  const fake = fakeDb({
    [LIST]: [{ data: listed.map(listRow), count: 41 }],
    students: [{ data: [] }],
  });
  const { fit, forSave, girlsWithMan } = watchedFit({ ruleOn, students, planned: { huda: [MAN] } });
  const service = new StudentReads(new StudentReadsRepo(fake.db), fit, readerOf(StudentsSettings));
  const asked = (method: string) =>
    fake.calls.filter((c) => c.table === LIST && c.method === method).map((c) => c.args);
  return { ...fake, service, asked, forSave, girlsWithMan };
}

describe('GET /students names the girls whom a man teaches now (R-OPEN-02)', () => {
  it('counts them all beside any page, and names the man in their rows only', async () => {
    const { service, asked, forSave } = reads({ listed: ['reem', 'mona'] });
    const page = await service.page(ALL);
    expect(page.girls_with_man).toBe(2);
    expect(page.items.map((s) => [s.id, s.man_name])).toEqual([
      ['reem', MAN],
      ['mona', null],
    ]);
    expect(page).toMatchObject({ total: 41, page: 1, pageSize: 20 });
    expect(asked('in')).toEqual([]);
    expect(forSave).not.toHaveBeenCalled();
  });

  it('says nothing about it while men may teach girls: null, and no man in any row', async () => {
    const page = await reads({ ruleOn: false, listed: ['reem'] }).service.page(ALL);
    expect(page.girls_with_man).toBeNull();
    expect(page.items.map((s) => s.man_name)).toEqual([null]);
  });

  it('opens without the number and the men when the girls cannot be read', async () => {
    const { service, girlsWithMan } = reads({ listed: ['reem', 'mona'] });
    girlsWithMan.mockRejectedValueOnce(new Error('no line'));
    const page = await service.page(ALL);
    expect(page).toMatchObject({ total: 41, page: 1 });
    expect(page).not.toHaveProperty('girls_with_man');
    expect(page.items.map((s) => s.man_name)).toEqual([null, null]);
  });
});

describe('GET /students?woman=needed lists only them', () => {
  it('by their codes, which are short enough for the address', async () => {
    const { service, asked } = reads({ listed: ['reem', 'huda'] });
    const page = await service.page(NEEDED);
    expect(asked('in')).toEqual([['code', ['AB-reem', 'AB-huda']]]);
    expect(page.items.map((s) => s.man_name)).toEqual([MAN, MAN]);
    expect(page.girls_with_man).toBe(2);
  });

  it('beside every other filter, the search, the sort and the page', async () => {
    const { service, asked } = reads();
    await service.page({
      ...{ ...NEEDED, status: ['active'], program: 'quran', code: '01', search: 'سهيلة' },
      ...{ sort: 'name', dir: 'desc', page: 2, pageSize: 10 },
    });
    expect(asked('in')).toEqual([
      ['status', ['active']],
      ['code', ['AB-reem', 'AB-huda']],
    ]);
    expect(asked('eq')).toEqual([['program', 'quran']]);
    expect(asked('ilike')).toEqual([['code', '%01%']]);
    expect(asked('or')).toHaveLength(1);
    expect(asked('order')[0]).toEqual(['name_normalized', { ascending: false }]);
    expect(asked('range')).toEqual([[10, 19]]);
  });

  it('is an empty page without another read when nobody waits', async () => {
    const { service, trips } = reads({ students: [aStudentFile({ teacher_id: WOMAN })] });
    expect(await service.page({ ...NEEDED, page: 3 })).toEqual({
      ...{ items: [], total: 0, page: 3, pageSize: 20, girls_with_man: 0 },
    });
    expect(trips).toEqual([]);
  });

  it('fails when they cannot be read: every student would pass for one of them', async () => {
    const { service, girlsWithMan } = reads({ listed: ['reem', 'mona'] });
    girlsWithMan.mockRejectedValueOnce(new Error('no line'));
    await expect(service.page(NEEDED)).rejects.toThrow('no line');
  });

  it('is the whole list while the rule is off, for a link that was kept', async () => {
    const { service, asked } = reads({ ruleOn: false, listed: ['mona'] });
    const page = await service.page(NEEDED);
    expect(asked('in')).toEqual([]);
    expect(page).toMatchObject({ total: 41, girls_with_man: null });
    expect(page.items).toHaveLength(1);
  });
});

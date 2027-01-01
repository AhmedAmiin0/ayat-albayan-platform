import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { StudentReadsRepo } from '@/modules/people/students/reads/student-reads.repo';

/** One page and one count per status, all answered alike. */
const repoWith = (answer: FakeResult) =>
  new StudentReadsRepo(fakeDb({ v_student_list: Array.from({ length: 9 }, () => answer) }).db);

describe('students queries without an answer (R-STU-01)', () => {
  it('a count the table does not give reads as none, in the page and per status', async () => {
    const noCount = { data: [], count: null };
    const repo = repoWith(noCount);
    expect((await repo.page({ search: '', page: 1, pageSize: 20 })).total).toBe(0);
    expect(new Set(Object.values(await repo.countByStatus({})))).toEqual(new Set([0]));
  });

  it('a failed read or count is an error, never an empty list', async () => {
    const error = { code: 'XX000', message: 'down', details: '', hint: '' };
    const repo = repoWith({ data: null, error });
    await expect(repo.page({ search: '', page: 1, pageSize: 20 })).rejects.toThrow();
    await expect(repo.countByStatus({})).rejects.toThrow();
  });
});

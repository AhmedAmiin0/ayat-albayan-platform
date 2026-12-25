import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { listTeacherOptions } from './students.repo';

describe('students queries (R-STU-01, R-NFR-08)', () => {
  it('teacher options are active teachers only', async () => {
    const { db, argsOf } = fakeDb({ teachers: [{ data: [{ id: 't1' }] }] });
    await expect(listTeacherOptions(db)).resolves.toEqual([{ id: 't1' }]);
    expect(argsOf('teachers', 'eq')).toEqual(['status', 'active']);
  });
});

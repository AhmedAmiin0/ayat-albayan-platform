import { describe, expect, it, vi } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import type { Db } from '@/common/db/db.module';
import { aFit } from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { SalesTeacherAssign } from '@/modules/sales/sales-money/teacher/sales-teacher-assign';

const PICK = { studentId: 's', teacherId: 't' };

const dbWith = (result: { data: unknown; error: { message: string; code: string } | null }) => {
  const rpc = vi.fn(async () => result);
  return { db: { rpc } as unknown as Db, rpc };
};

describe('SalesTeacherAssign.assign (migration 972)', () => {
  it('calls assign_student_teacher with the student, the teacher and her as the actor', async () => {
    const { db, rpc } = dbWith({ data: true, error: null });
    await expect(
      new SalesTeacherAssign(db, aFit()).assign({ studentId: 's', teacherId: 't', actorId: 'a' }),
    ).resolves.toBe(true);
    expect(rpc).toHaveBeenCalledWith('assign_student_teacher', {
      p_student: 's',
      p_teacher: 't',
      p_actor: 'a',
    });
  });

  it('ensure: an active teacher passes; none found is 400 teacher_not_found', async () => {
    const found = (data: unknown) => {
      const q: Record<string, unknown> = {};
      Object.assign(q, {
        select: () => q,
        eq: () => q,
        maybeSingle: async () => ({ data, error: null }),
      });
      return { from: vi.fn(() => q) } as unknown as Db;
    };
    await expect(
      new SalesTeacherAssign(found({ id: 't' }), aFit()).ensure(PICK),
    ).resolves.toBeUndefined();
    await expect(new SalesTeacherAssign(found(null), aFit()).ensure(PICK)).rejects.toMatchObject({
      response: { code: 'teacher_not_found' },
    });
  });

  it('an unknown or inactive teacher is 400 teacher_not_found', async () => {
    const { db } = dbWith({ data: null, error: { message: 'teacher_not_found', code: 'P0001' } });
    await expect(
      new SalesTeacherAssign(db, aFit()).assign({ studentId: 's', teacherId: 't', actorId: 'a' }),
    ).rejects.toMatchObject({
      response: { code: 'teacher_not_found' },
    });
  });
});

describe('SalesTeacherAssign error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const { db } = dbWith({ data: null, error: PG_ERRORS.unique });
    expect(
      await answerOfRejection(
        new SalesTeacherAssign(db, aFit()).assign({
          studentId: 's1',
          teacherId: 't1',
          actorId: 'a1',
        }),
      ),
    ).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const { db } = dbWith({ data: null, error: PG_ERRORS.other });
    expect(
      await answerOfRejection(
        new SalesTeacherAssign(db, aFit()).assign({
          studentId: 's1',
          teacherId: 't1',
          actorId: 'a1',
        }),
      ),
    ).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});

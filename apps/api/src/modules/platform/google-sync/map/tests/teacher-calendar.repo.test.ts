import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { TeacherCalendarRepo } from '@/modules/platform/google-sync/map/teacher-calendar.repo';

describe('TeacherCalendarRepo', () => {
  it('moves the owner only when it differs', async () => {
    const { db, argsOf } = fakeDb({ teachers: [{ data: [{ id: 't1' }] }] });
    const input = { teacherId: 't1', owner: 'platform' as const, actorId: 'a1' };
    const res = await new TeacherCalendarRepo(db).setOwner(input);
    expect(argsOf('teachers', 'neq')).toEqual(['calendar_owner', 'platform']);
    expect(res.data).toEqual([{ id: 't1' }]);
  });

  it('counts the managed events of one teacher', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:google_teacher_calendar_counts': [{ data: [] }] });
    await new TeacherCalendarRepo(db).counts('t1');
    expect(argsOf('rpc:google_teacher_calendar_counts', 'rpc')).toEqual([{ p_teacher_id: 't1' }]);
  });
});

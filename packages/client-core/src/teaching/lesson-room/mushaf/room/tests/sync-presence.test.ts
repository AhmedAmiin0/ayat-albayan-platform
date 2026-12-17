import { describe, expect, it } from 'vitest';
import type { MushafSender } from '../../model';
import { aClassroom } from '../../testing/mushaf-classroom';
import { ADMIN, STUDENT, TEACHER } from '../../testing/mushaf-state.builder';

const GUARDIAN: MushafSender = { identity: 'guardian-1', role: 'guardian' };
const ADMIN_2: MushafSender = { identity: 'admin-0', role: 'admin' };

/** Sync chunks the room carried to `identity` since `from` packets. */
const syncsTo = (room: ReturnType<typeof aClassroom>['room'], identity: string) =>
  room.sent().filter((p) => p.msg?.t === 'sync' && p.to?.includes(identity)).length;

describe('mushaf sync: joins and leaves', () => {
  it('a guardian, who cannot send, gets the shared page pushed when they join', () => {
    const { join } = aClassroom();
    const teacher = join(TEACHER);
    teacher.open(3);
    teacher.mark('2:6:1', 'mistake');
    const guardian = join(GUARDIAN);
    expect(guardian.state.getState()).toMatchObject({ open: true, page: 3 });
    expect(guardian.state.getState().marks).toEqual({ '2:6:1': 'mistake' });
  });

  it('only the teacher answers a join when an admin is there too', () => {
    const { join, room } = aClassroom();
    join(ADMIN).open(2);
    join(TEACHER);
    join(GUARDIAN);
    expect(room.sent().filter((p) => p.from === ADMIN.identity && p.to?.includes('guardian-1')))
      .toEqual([]);
    expect(syncsTo(room, 'guardian-1')).toBe(1);
  });

  it('with no teacher, the lowest identity among the leaders answers', () => {
    const { join, room } = aClassroom();
    join(ADMIN).open(2);
    join(ADMIN_2);
    join(STUDENT);
    const answers = room.sent().filter((p) => p.msg?.t === 'sync' && p.to?.includes('student-1'));
    expect(new Set(answers.map((p) => p.from))).toEqual(new Set(['admin-0']));
  });

  it('clears the pointer of someone who leaves', () => {
    const { join, room } = aClassroom();
    const teacher = join(TEACHER);
    teacher.open(2);
    teacher.setStudentPerm(true);
    const student = join(STUDENT);
    student.point('2:6:1');
    expect(teacher.state.getState().pointers).toHaveProperty('student-1');
    room.leave(STUDENT.identity);
    expect(teacher.state.getState().pointers).toEqual({});
  });
});

import { MUSHAF_TOPIC } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { aClassroom } from '../../testing/mushaf-classroom';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';

const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));

describe('mushaf sync: who may send', () => {
  it('drops a guest message that claims to come from the teacher', () => {
    const { join, room } = aClassroom();
    const student = join(STUDENT);
    const forged = { t: 'mark', w: '1:1:1', k: 'mistake', from: TEACHER.identity, role: 'teacher' };
    room.inject({ bytes: bytes(forged), topic: MUSHAF_TOPIC, from: STUDENT });
    room.inject({
      bytes: bytes({ t: 'mark', w: '1:1:1', k: 'mistake' }),
      topic: MUSHAF_TOPIC,
      from: STUDENT,
    });
    room.inject({ bytes: bytes({ t: 'perm', student: true }), topic: MUSHAF_TOPIC, from: STUDENT });
    expect(student.state.getState()).toMatchObject({ marks: {}, studentPerm: false });
  });

  it('drops a sync from a student, so a guest cannot repaint a late joiner', () => {
    const { join, room } = aClassroom();
    const late = join({ identity: 'late-1', role: 'guest' });
    const sync = {
      t: 'sync',
      first: true,
      on: true,
      p: 9,
      f: true,
      st: true,
      m: [['1:1:1', 'note']],
      sh: [],
    };
    room.inject({ bytes: bytes(sync), topic: MUSHAF_TOPIC, from: STUDENT });
    expect(late.state.getState()).toMatchObject({ open: false, marks: {} });
  });

  it('only a leader answers a sync-request', () => {
    const { join, room } = aClassroom();
    const student = join(STUDENT);
    student.receive({ t: 'open', on: true, p: 4 }, TEACHER);
    const before = room.stats().packets;
    const late = join({ identity: 'late-1', role: 'guest' });
    expect(room.stats().packets).toBe(before + 1);
    expect(late.state.getState().open).toBe(false);
  });
});

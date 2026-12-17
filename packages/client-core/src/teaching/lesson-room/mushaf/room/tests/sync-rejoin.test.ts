import { describe, expect, it } from 'vitest';
import { aClassroom } from '../../testing/mushaf-classroom';
import { memoryMushafStorage } from '../../testing/mushaf-storage.fake';
import { ADMIN, STUDENT, TEACHER } from '../../testing/mushaf-state.builder';

const REJOINED = { identity: 'teacher-2', role: 'teacher' } as const;

describe('mushaf sync: a leader reloads', () => {
  it('alone, the saved page is the truth: students drop marks the teacher erased', () => {
    const { join, room } = aClassroom();
    const saved = { key: 'lesson-L1', storage: memoryMushafStorage() };
    const teacher = join(TEACHER, { saved });
    teacher.open(2);
    teacher.mark('2:6:1', 'mistake');
    teacher.mark('2:6:2', 'note');
    const student = join(STUDENT);
    room.leave(TEACHER.identity);
    student.receive({ t: 'mark', w: '2:6:3', k: 'note' }, TEACHER);
    const back = join(REJOINED, { saved });
    expect(back.state.getState().marks).toEqual({ '2:6:1': 'mistake', '2:6:2': 'note' });
    expect(student.state.getState().marks).toEqual({ '2:6:1': 'mistake', '2:6:2': 'note' });
    back.erase('2:6:1');
    expect(student.state.getState().marks).toEqual({ '2:6:2': 'note' });
  });

  it('with another leader there, that leader answers and the rejoined teacher takes its page', () => {
    const { join, room } = aClassroom();
    const admin = join(ADMIN);
    admin.open(5);
    admin.mark('2:6:1', 'tajweed');
    const back = join(REJOINED);
    expect(back.state.getState()).toMatchObject({ open: true, page: 5 });
    expect(back.state.getState().marks).toEqual({ '2:6:1': 'tajweed' });
    const broadcast = room.sent().filter((p) => p.from === 'teacher-2' && p.msg?.t === 'sync');
    expect(broadcast).toEqual([]);
  });
});

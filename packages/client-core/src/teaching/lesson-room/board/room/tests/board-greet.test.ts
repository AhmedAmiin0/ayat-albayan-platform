import { afterEach, describe, expect, it, vi } from 'vitest';
import { boardGreeter, connectBoard } from '..';
import { createBoardStore } from '../../store';
import { memoryRoom } from './board-memory-room';

afterEach(() => {
  vi.useRealTimers();
});

describe('the board for a newcomer (a guardian cannot send a sync-request)', () => {
  it('a guardian who joins after the board opened gets it unasked from its holder', () => {
    vi.useFakeTimers();
    const room = memoryRoom();
    const teacher = createBoardStore({ identity: 't', role: 'teacher' });
    const offTeacher = connectBoard(teacher, room.join(teacher.me));
    teacher.setOpen(true);
    const guardian = createBoardStore({ identity: 'g', role: 'guardian' });
    const offGuardian = connectBoard(guardian, room.join(guardian.me));
    vi.advanceTimersByTime(3000);
    expect(guardian.view.getState().board.open).toBe(true);
    expect(room.sent.filter((s) => s.from === 'g')).toEqual([]);
    offTeacher();
    offGuardian();
  });

  it('only the holder sends the board to a newcomer; a guest seat holding strokes does not', () => {
    vi.useFakeTimers();
    const room = memoryRoom();
    const teacher = createBoardStore({ identity: 't', role: 'teacher' });
    const student = createBoardStore({ identity: 's', role: 'guest' });
    const offs = [
      connectBoard(teacher, room.join(teacher.me)),
      connectBoard(student, room.join(student.me)),
    ];
    teacher.setOpen(true);
    teacher.setStudentsCanDraw(true);
    student.pen.begin(0.1, 0.1);
    student.pen.end();
    const guardian = createBoardStore({ identity: 'g', role: 'guardian' });
    offs.push(connectBoard(guardian, room.join(guardian.me)));
    vi.advanceTimersByTime(10_000);
    const toNewcomer = room.sent.filter((s) => s.to?.includes('g'));
    expect(toNewcomer.length).toBeGreaterThan(0);
    expect(toNewcomer.every((s) => s.from === 't')).toBe(true);
    offs.forEach((off) => off());
  });

  it('a teacher and an admin both in the room: one of them sends the newcomer the board', () => {
    vi.useFakeTimers();
    const room = memoryRoom();
    const teacher = createBoardStore({ identity: 't', role: 'teacher' });
    const admin = createBoardStore({ identity: 'a', role: 'admin' });
    const offs = [
      connectBoard(teacher, room.join(teacher.me)),
      connectBoard(admin, room.join(admin.me)),
    ];
    teacher.setOpen(true);
    const guardian = createBoardStore({ identity: 'g', role: 'guardian' });
    offs.push(connectBoard(guardian, room.join(guardian.me)));
    vi.advanceTimersByTime(10_000);
    const senders = new Set(room.sent.filter((s) => s.to?.includes('g')).map((s) => s.from));
    expect(senders.size).toBe(1);
    expect(guardian.view.getState().board.open).toBe(true);
    offs.forEach((off) => off());
  });

  it('greets only whom it is told to: the others ask for the board themselves', () => {
    vi.useFakeTimers();
    const give = vi.fn();
    const greet = boardGreeter({
      me: { identity: 't', role: 'teacher' },
      holds: () => true,
      greets: (who) => who.role === 'guardian',
      give,
    });
    greet.hear({ t: 'joined', who: { identity: 's', role: 'guest' } });
    greet.hear({ t: 'joined', who: { identity: 'g', role: 'guardian' } });
    vi.advanceTimersByTime(10_000);
    greet.stop();
    expect(new Set(give.mock.calls.flat())).toEqual(new Set(['g']));
  });
});

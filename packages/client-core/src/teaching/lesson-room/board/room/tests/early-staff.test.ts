import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BoardStore } from '../../store';
import { ADMIN, boardOf, drawLine, GUARDIAN, lesson, STUDENT, TEACHER } from './board-lesson';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** The teacher's lesson: the board is open, the students write and a line is drawn. */
function teaching() {
  const room = lesson();
  const teacher = room.enter(TEACHER);
  const student = room.enter(STUDENT);
  teacher.setOpen(true);
  teacher.setStudentsCanDraw(true);
  drawLine(teacher);
  vi.advanceTimersByTime(15_000);
  return { ...room, teacher, student };
}

const studentsWrite = (seats: BoardStore[]) => seats.map((seat) => boardOf(seat).studentsCanDraw);

describe('the greeting of a staff seat that holds an older copy of the board', () => {
  it.each([200, 4000])(
    'known after %i ms: a board opened on joining stays open, though the other had closed it',
    (knownAfter) => {
      const { enter } = lesson();
      const [admin, family] = [enter(ADMIN), enter(GUARDIAN)];
      drawLine(admin);
      const teacher = enter(TEACHER, knownAfter);
      teacher.setOpen(true);
      vi.advanceTimersByTime(knownAfter);
      expect(boardOf(teacher).open).toBe(true);
      vi.advanceTimersByTime(20_000);
      expect([boardOf(admin), boardOf(family)]).toEqual([boardOf(teacher), boardOf(teacher)]);
    },
  );

  it('does not undo what the teacher did while reconnecting', () => {
    const { enter, seat } = lesson();
    const [admin, student] = [enter(ADMIN), enter(STUDENT)];
    const teacher = seat(TEACHER);
    teacher.board.setOpen(true);
    teacher.board.allow(STUDENT.identity, true);
    drawLine(teacher.board);
    vi.advanceTimersByTime(15_000);
    teacher.drop();
    teacher.board.undo();
    teacher.board.allow(STUDENT.identity, false);
    teacher.board.setOpen(false);
    const left = boardOf(teacher.board);
    teacher.back(200);
    vi.advanceTimersByTime(20_000);
    expect([teacher.board, admin, student].map(boardOf)).toEqual([left, left, left]);
  });

  it('leaves alone what its own seat has changed since', () => {
    const { enter } = lesson();
    const admin = enter(ADMIN);
    drawLine(admin);
    const teacher = enter(TEACHER, 200);
    teacher.setOpen(true);
    vi.advanceTimersByTime(2000);
    admin.setOpen(false);
    vi.advanceTimersByTime(20_000);
    expect([admin, teacher].map((seat) => boardOf(seat).open)).toEqual([false, false]);
  });
});

describe('a second staff seat that comes into a lesson', () => {
  it('gets the board from the teacher, though its own ask came before it was known', () => {
    const { enter, teacher } = teaching();
    const admin = enter(ADMIN, 200);
    vi.advanceTimersByTime(700);
    expect(boardOf(admin)).toEqual(boardOf(teacher));
  });

  it('takes nobody’s pen by pressing «open» as it comes in', () => {
    const { enter, teacher, student } = teaching();
    const admin = enter(ADMIN, 200);
    admin.setOpen(true);
    vi.advanceTimersByTime(20_000);
    expect(studentsWrite([teacher, student, admin])).toEqual([true, true, true]);
  });

  it('then greets the next newcomer alone, with the whole board', () => {
    const { enter, teacher, toldBy } = teaching();
    enter(ADMIN, 200);
    vi.advanceTimersByTime(15_000);
    const guardian = enter(GUARDIAN);
    vi.advanceTimersByTime(15_000);
    expect(boardOf(guardian)).toEqual(boardOf(teacher));
    expect(toldBy(TEACHER).filter((s) => s.to?.includes(GUARDIAN.identity))).toEqual([]);
  });
});

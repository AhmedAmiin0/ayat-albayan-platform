import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BoardStore } from '../../store';
import { drawLine, GUARDIAN, lesson, STUDENT, strokesOf, TEACHER } from './board-lesson';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** One line of `points` points, 16 ms apart, from the moment of the call. */
function writeSlowly(board: BoardStore, points: number): void {
  board.pen.begin(0.1, 0.1);
  Array.from({ length: points - 1 }, (_, i) => i + 1).forEach((i) => {
    vi.advanceTimersByTime(16);
    board.pen.extend(0.1 + i / 100, 0.1);
  });
  board.pen.end();
}

describe('the lines of a teacher who has just joined', () => {
  it('one drawn before the family knows of the teacher reaches it whole', () => {
    const { enter } = lesson();
    const family = enter(GUARDIAN);
    const teacher = enter(TEACHER, 300);
    writeSlowly(teacher, 30);
    vi.advanceTimersByTime(1000);
    expect(strokesOf(teacher)[0]?.pts).toHaveLength(60);
    expect(strokesOf(family)).toEqual(strokesOf(teacher));
  });

  it('one still being drawn when it is sent again has no point twice', () => {
    const { enter } = lesson();
    const family = enter(GUARDIAN);
    const teacher = enter(TEACHER, 200);
    teacher.setOpen(true);
    vi.advanceTimersByTime(800);
    writeSlowly(teacher, 30);
    vi.advanceTimersByTime(20_000);
    expect(strokesOf(family)).toEqual(strokesOf(teacher));
  });

  it('nor has a newcomer who is greeted, or asks, in the middle of a line', () => {
    const { enter } = lesson();
    const teacher = enter(TEACHER);
    teacher.setOpen(true);
    const greeted = enter(GUARDIAN);
    vi.advanceTimersByTime(2990);
    teacher.pen.begin(0.1, 0.1);
    teacher.pen.extend(0.2, 0.1);
    vi.advanceTimersByTime(10);
    const asking = enter(STUDENT);
    teacher.pen.extend(0.3, 0.1);
    teacher.pen.end();
    expect(strokesOf(teacher)[0]?.pts).toEqual([0.1, 0.1, 0.2, 0.1, 0.3, 0.1]);
    expect(strokesOf(greeted)).toEqual(strokesOf(teacher));
    expect(strokesOf(asking)).toEqual(strokesOf(teacher));
  });

  it('one rubbed out once the family knows of the teacher stays under the eraser', () => {
    const { enter } = lesson();
    const family = enter(GUARDIAN);
    const teacher = enter(TEACHER, 1500);
    drawLine(teacher);
    vi.advanceTimersByTime(1600);
    teacher.setTool('eraser');
    drawLine(teacher);
    vi.advanceTimersByTime(20_000);
    expect(strokesOf(family).map((s) => s.erase)).toEqual([false, true]);
  });

  it('one undone or cleared is not sent again', () => {
    const { enter, toldBy } = lesson();
    enter(GUARDIAN);
    const teacher = enter(TEACHER, 200);
    drawLine(teacher);
    teacher.clear();
    vi.advanceTimersByTime(20_000);
    expect(toldBy(TEACHER)).toEqual([]);
  });
});

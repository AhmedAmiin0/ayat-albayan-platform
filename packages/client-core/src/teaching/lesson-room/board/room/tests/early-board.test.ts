import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Drawer } from '../../model';
import { ADMIN, boardOf, drawLine, GUARDIAN, lesson, STUDENT, TEACHER } from './board-lesson';

const KNOWN_AFTER = 200;
const ASSISTANT: Drawer = { identity: 'assistant-1', role: 'assistant' };

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('a board changed before the others know of the newcomer who changed it', () => {
  it('opened at once by a teacher who joins: the family waiting there sees it in a second', () => {
    const { enter } = lesson();
    const family = enter(GUARDIAN);
    const teacher = enter(TEACHER, KNOWN_AFTER);
    teacher.setOpen(true);
    vi.advanceTimersByTime(KNOWN_AFTER);
    drawLine(teacher);
    expect(boardOf(family).open).toBe(false);
    vi.advanceTimersByTime(1000);
    expect(boardOf(family).open).toBe(true);
    expect(boardOf(family).strokes).toEqual(boardOf(teacher).strokes);
  });

  it.each([1000, 2000, 2900, 3100, 4000, 6900, 8000])(
    'known after %i ms: the family gets it, and an admin there never closes it on them',
    (knownAfter) => {
      const { enter } = lesson();
      const [admin, family] = [enter(ADMIN), enter(GUARDIAN)];
      const teacher = enter(TEACHER, knownAfter);
      teacher.setOpen(true);
      vi.advanceTimersByTime(knownAfter);
      drawLine(teacher);
      vi.advanceTimersByTime(20_000);
      expect([teacher, admin, family].map((seat) => boardOf(seat).open)).toEqual([
        true,
        true,
        true,
      ]);
    },
  );

  it('the pen given to all, or to one: the student gets it too', () => {
    const { enter } = lesson();
    const student = enter(STUDENT);
    const teacher = enter(TEACHER, KNOWN_AFTER);
    teacher.setStudentsCanDraw(true);
    teacher.allow(STUDENT.identity, true);
    vi.advanceTimersByTime(1000);
    expect(boardOf(student)).toMatchObject({ studentsCanDraw: true, allowed: [STUDENT.identity] });
  });
});

describe('a newcomer says again only what it must', () => {
  it('one who changed nothing tells those who were here nothing', () => {
    const { enter, toldBy } = lesson();
    enter(TEACHER).setOpen(true);
    enter(ADMIN);
    vi.advanceTimersByTime(20_000);
    expect(toldBy(ADMIN)).toEqual([]);
  });

  it('answering one who asks for the board is no change: nothing is said again', () => {
    const { enter, toldBy } = lesson();
    enter(TEACHER).setOpen(true);
    enter(ASSISTANT);
    enter(STUDENT);
    vi.advanceTimersByTime(20_000);
    expect(toldBy(ASSISTANT).length).toBeGreaterThan(0);
    expect(toldBy(ASSISTANT).filter((s) => !s.to?.includes(STUDENT.identity))).toEqual([]);
  });

  it('a change is said again five times in all, not more each time', () => {
    const { enter, toldBy } = lesson();
    enter(GUARDIAN);
    enter(TEACHER).setOpen(true);
    vi.advanceTimersByTime(20_000);
    expect(toldBy(TEACHER).map((s) => s.msg)).toEqual(
      Array.from({ length: 5 }, () => ({ t: 'open', open: true })),
    );
  });

  it('a change made long after joining is not said again', () => {
    const { enter, toldBy } = lesson();
    enter(GUARDIAN);
    const teacher = enter(TEACHER);
    vi.advanceTimersByTime(10_000);
    teacher.setOpen(true);
    vi.advanceTimersByTime(20_000);
    expect(toldBy(TEACHER)).toEqual([]);
  });

  it('a student allowed to draw says nothing again: the staff hold the board', () => {
    const { enter, toldBy } = lesson();
    const teacher = enter(TEACHER);
    teacher.setOpen(true);
    teacher.setStudentsCanDraw(true);
    const student = enter(STUDENT);
    drawLine(student);
    vi.advanceTimersByTime(20_000);
    expect(toldBy(STUDENT)).toEqual([]);
  });

  it('what another staff seat has changed back since then stays as they left it', () => {
    const { enter } = lesson();
    const admin = enter(ADMIN);
    const teacher = enter(TEACHER, KNOWN_AFTER);
    teacher.setOpen(true);
    vi.advanceTimersByTime(1500);
    admin.setOpen(false);
    vi.advanceTimersByTime(20_000);
    expect([boardOf(admin).open, boardOf(teacher).open]).toEqual([false, false]);
  });
});

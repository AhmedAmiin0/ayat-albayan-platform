// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { connectBoard, useRoomBoard } from '..';
import { createBoardStore } from '../../store';
import {
  ADMIN,
  authorsOf,
  boardOf,
  drawLine,
  GUARDIAN,
  lesson,
  STUDENT,
  strokesOf,
  TEACHER,
} from './board-lesson';
import { memoryRoom } from './board-memory-room';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe('a teacher who reconnects with an old copy of the board and draws a line', () => {
  it('a line the student undid meanwhile stays undone', () => {
    const { enter, seat } = lesson();
    const student = enter(STUDENT);
    const teacher = seat(TEACHER);
    teacher.board.setStudentsCanDraw(true);
    drawLine(student);
    vi.advanceTimersByTime(15_000);
    teacher.drop();
    student.undo();
    teacher.back(200);
    drawLine(teacher.board);
    vi.advanceTimersByTime(20_000);
    expect(authorsOf(student)).toEqual([TEACHER.identity]);
  });

  it('a board the admin cleared and closed meanwhile stays closed, with the new line alone', () => {
    const { enter, seat } = lesson();
    const [admin, family] = [enter(ADMIN), enter(GUARDIAN)];
    const teacher = seat(TEACHER);
    teacher.board.setOpen(true);
    drawLine(teacher.board);
    drawLine(teacher.board);
    vi.advanceTimersByTime(15_000);
    teacher.drop();
    admin.clear();
    admin.setOpen(false);
    teacher.back(200);
    drawLine(teacher.board);
    vi.advanceTimersByTime(20_000);
    expect(boardOf(family).open).toBe(false);
    expect(strokesOf(family)).toEqual(strokesOf(teacher.board).slice(-1));
  });
});

describe('a phone that reconnects for a moment', () => {
  function onPhone() {
    const room = memoryRoom();
    const student = createBoardStore(STUDENT);
    connectBoard(student, room.join(STUDENT));
    const transport = room.join(TEACHER);
    const { result, rerender } = renderHook(
      ({ connected }: { connected: boolean }) =>
        useRoomBoard({ me: TEACHER, transport, connected }),
      { initialProps: { connected: true } },
    );
    return {
      student,
      teacher: result.current.store,
      connect: (on: boolean) => rerender({ connected: on }),
    };
  }

  it('does not bring back a line undone while it was away', () => {
    const { student, teacher, connect } = onPhone();
    teacher.setStudentsCanDraw(true);
    drawLine(student);
    vi.advanceTimersByTime(15_000);
    connect(false);
    student.undo();
    connect(true);
    drawLine(teacher);
    vi.advanceTimersByTime(20_000);
    expect(authorsOf(student)).toEqual([TEACHER.identity]);
  });

  it('says what the teacher did while it was away as soon as it is back', () => {
    const { student, teacher, connect } = onPhone();
    teacher.setOpen(true);
    vi.advanceTimersByTime(15_000);
    connect(false);
    drawLine(teacher);
    teacher.setOpen(false);
    expect(boardOf(student)).toMatchObject({ open: true, strokes: [] });
    connect(true);
    expect(boardOf(student)).toEqual(boardOf(teacher));
  });
});

describe('a change made while the connection was away, and lost again on the way back', () => {
  it('a close, a line and an undo reach the family once it knows the teacher again', () => {
    const { enter, seat } = lesson();
    const family = enter(GUARDIAN);
    const teacher = seat(TEACHER);
    teacher.board.setOpen(true);
    drawLine(teacher.board);
    vi.advanceTimersByTime(15_000);
    teacher.drop();
    teacher.board.undo();
    drawLine(teacher.board);
    teacher.board.setOpen(false);
    teacher.back(200);
    vi.advanceTimersByTime(1000);
    expect(boardOf(family)).toEqual(boardOf(teacher.board));
  });
});

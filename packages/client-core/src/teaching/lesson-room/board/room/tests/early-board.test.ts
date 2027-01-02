import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { boardGreeter, connectBoard } from '..';
import { EMPTY_BOARD, type Drawer } from '../../model';
import { createBoardStore, type BoardStore } from '../../store';
import { memoryRoom } from './board-memory-room';

const KNOWN_AFTER = 200;
const TEACHER: Drawer = { identity: 't', role: 'teacher' };
const GUARDIAN: Drawer = { identity: 'g', role: 'guardian' };
const ADMIN: Drawer = { identity: 'a', role: 'admin' };

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

const boardOf = (store: BoardStore) => store.view.getState().board;

function lesson() {
  const room = memoryRoom();
  const enter = (who: Drawer, knownAfter?: number) => {
    const store = createBoardStore(who);
    connectBoard(store, room.join(who, knownAfter));
    return store;
  };
  const toldBy = (identity: string) => room.sent.filter((s) => s.from === identity && s.to);
  return { enter, toldBy };
}

const drawLine = (store: BoardStore) => {
  store.pen.begin(0.1, 0.1);
  store.pen.end();
};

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

  it('another staff seat, which greets the newcomer, never closes the board on them', () => {
    const { enter } = lesson();
    const admin = enter(ADMIN);
    const teacher = enter(TEACHER, KNOWN_AFTER);
    teacher.setOpen(true);
    vi.advanceTimersByTime(KNOWN_AFTER);
    drawLine(teacher);
    vi.advanceTimersByTime(20_000);
    expect(boardOf(teacher).open).toBe(true);
    expect(boardOf(admin).open).toBe(true);
  });

  it('a family that only learns of the teacher seconds later still gets it', () => {
    const { enter } = lesson();
    const family = enter(GUARDIAN);
    enter(TEACHER, 4000).setOpen(true);
    vi.advanceTimersByTime(10_000);
    expect(boardOf(family).open).toBe(true);
  });
});

describe('a newcomer repeats the board only when it must', () => {
  it('one who changed nothing tells those who were here nothing', () => {
    const { enter, toldBy } = lesson();
    enter(TEACHER).setOpen(true);
    enter(ADMIN);
    vi.advanceTimersByTime(20_000);
    expect(toldBy('a')).toEqual([]);
  });

  it('a change made long after joining is not repeated', () => {
    const { enter, toldBy } = lesson();
    enter(GUARDIAN);
    const teacher = enter(TEACHER);
    vi.advanceTimersByTime(10_000);
    teacher.setOpen(true);
    vi.advanceTimersByTime(20_000);
    expect(toldBy('t')).toEqual([]);
  });

  it('a student allowed to draw repeats nothing: the staff hold the board', () => {
    const { enter, toldBy } = lesson();
    const teacher = enter(TEACHER);
    teacher.setOpen(true);
    teacher.setStudentsCanDraw(true);
    const student = enter({ identity: 's', role: 'guest' });
    drawLine(student);
    vi.advanceTimersByTime(20_000);
    expect(toldBy('s')).toEqual([]);
  });
});

describe('who the early board still goes to', () => {
  function opened() {
    const send = vi.fn();
    const board = () => ({ ...EMPTY_BOARD, open: true });
    const greet = boardGreeter({ me: TEACHER, board, send });
    greet.hear({ t: 'here', who: GUARDIAN });
    greet.said({ t: 'open', open: true });
    return { greet, send };
  }

  it('the one who was here first, three times in ten seconds', () => {
    const { send } = opened();
    vi.advanceTimersByTime(20_000);
    expect(send.mock.calls.map(([, to]: unknown[]) => to)).toEqual([['g'], ['g'], ['g']]);
  });

  it('nobody, once they have left', () => {
    const { greet, send } = opened();
    greet.hear({ t: 'left', who: GUARDIAN });
    vi.advanceTimersByTime(20_000);
    expect(send).not.toHaveBeenCalled();
  });

  it('nobody, once this viewer has left', () => {
    const { greet, send } = opened();
    greet.stop();
    vi.advanceTimersByTime(20_000);
    expect(send).not.toHaveBeenCalled();
  });
});

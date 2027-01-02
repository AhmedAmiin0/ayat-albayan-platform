import type { Stroke } from '@ab/shared/board';
import { connectBoard } from '..';
import type { BoardState, Drawer } from '../../model';
import { createBoardStore, type BoardStore } from '../../store';
import { memoryRoom } from './board-memory-room';

// Test-only: a lesson's people, each with its own board in one memory room.

export const TEACHER: Drawer = { identity: 'teacher-1', role: 'teacher' };
export const ADMIN: Drawer = { identity: 'admin-1', role: 'admin' };
export const STUDENT: Drawer = { identity: 'guest-1', role: 'guest' };
export const GUARDIAN: Drawer = { identity: 'guardian-1', role: 'guardian' };

export const boardOf = (store: BoardStore): BoardState => store.view.getState().board;
export const strokesOf = (store: BoardStore): Stroke[] => boardOf(store).strokes;
export const authorsOf = (store: BoardStore): string[] => strokesOf(store).map((s) => s.by);

export function drawLine(store: BoardStore): void {
  store.pen.begin(0.1, 0.1);
  store.pen.extend(0.2, 0.2);
  store.pen.end();
}

interface Seat {
  board: BoardStore;
  /** Its connection drops: the others see it leave. */
  drop: () => void;
  /** LiveKit's full reconnect: the same seat joins again and the others learn of it once more. */
  back: (knownAfter?: number) => void;
}

interface Lesson {
  seat: (who: Drawer, knownAfter?: number) => Seat;
  enter: (who: Drawer, knownAfter?: number) => BoardStore;
  /** What `who` sent to named people only: its greetings, its answers and what it said again. */
  toldBy: (who: Drawer) => ReturnType<typeof memoryRoom>['sent'];
}

export function lesson(): Lesson {
  const room = memoryRoom();
  const seat = (who: Drawer, knownAfter?: number): Seat => {
    const board = createBoardStore(who);
    let off = connectBoard(board, room.join(who, knownAfter));
    return {
      board,
      drop: () => {
        off();
        room.leave(who.identity);
      },
      back: (after) => void (off = connectBoard(board, room.join(who, after))),
    };
  };
  return {
    seat,
    enter: (who, knownAfter) => seat(who, knownAfter).board,
    toldBy: (who) => room.sent.filter((s) => s.from === who.identity && s.to),
  };
}

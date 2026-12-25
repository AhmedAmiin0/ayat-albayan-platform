import type { BoardMessage } from '@ab/shared/board';
import { answerersOf } from '../../mushaf/model';
import { canManageBoard } from './board-permissions';
import { shouldAnswerSync } from './board-reducer';
import { syncMessages } from './board-sync';
import type { BoardRequest, BoardState, Drawer } from './board.types';

const ownStrokes = (board: BoardState, me: Drawer): BoardMessage[] => {
  const strokes = board.strokes.filter((s) => s.by === me.identity);
  return strokes.length === 0 ? [] : syncMessages({ ...board, strokes });
};

/** On LiveKit: everyone who holds a board answers with it, and receivers add it to their own. */
export const heldBoard = (board: BoardState, me: Drawer): BoardMessage[] =>
  shouldAnswerSync(board, me.role) ? syncMessages(board) : [];

/**
 * The board as a staff seat may tell it on Agora, where it decides on the receiver's. A page that
 * just opened may lack what the others show: what it holds goes out as a part of the board, and an
 * empty one not at all.
 */
export function tellBoard(board: BoardState, me: Drawer): BoardMessage[] {
  if (board.whole) return syncMessages(board);
  return heldBoard(board, me).map((msg) => ({ ...msg, partial: true }));
}

/**
 * What this viewer answers a board request with on Agora; empty when someone else answers it. One
 * staff seat does, the next one at each further try: the first may be gone though it still counts
 * as present, or hold nothing. With no staff seat but the asker, each holder sends its own strokes:
 * a receiver takes no others from a family seat.
 */
export function boardAnswer({ board, me, room, asker, tries = 0 }: BoardRequest): BoardMessage[] {
  const staff = answerersOf(room, asker, canManageBoard);
  if (staff.length === 0) return ownStrokes(board, me);
  return staff[tries % staff.length] === me.identity ? tellBoard(board, me) : [];
}

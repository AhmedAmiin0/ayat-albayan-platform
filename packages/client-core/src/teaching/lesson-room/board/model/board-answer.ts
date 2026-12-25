import type { BoardMessage } from '@ab/shared/board';
import { answererOf } from '../../mushaf/model';
import { canManageBoard } from './board-permissions';
import { syncMessages } from './board-sync';
import type { BoardRequest, BoardState, Drawer } from './board.types';

const ownStrokes = (board: BoardState, me: Drawer): BoardMessage[] => {
  const strokes = board.strokes.filter((s) => s.by === me.identity);
  return strokes.length === 0 ? [] : syncMessages({ ...board, strokes });
};

/**
 * What this viewer answers a board request with; empty when the answer is someone else's. One
 * staff seat sends the whole board, even an empty one, since the asker may still show what was
 * cleared. With no staff seat but the asker, each holder sends its own strokes: a receiver takes
 * no others from a family seat.
 */
export function boardAnswer({ board, me, room, asker }: BoardRequest): BoardMessage[] {
  const staff = answererOf(room, asker, canManageBoard);
  if (staff === null) return ownStrokes(board, me);
  return staff === me.identity ? syncMessages(board) : [];
}

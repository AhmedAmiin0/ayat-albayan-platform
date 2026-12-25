import type { JoinRole } from '@ab/schedule';
import type { BoardMessage, Stroke } from '@ab/shared/board';

export interface BoardState {
  strokes: Stroke[];
  /** The teacher lets every family seat draw. */
  studentsCanDraw: boolean;
  /** The staff opened the board for everyone. */
  open: boolean;
  /** Family seats the staff allowed to draw, by identity. */
  allowed: string[];
  /**
   * Strokes this viewer already had when it asked for the board: what was cleared or undone while
   * it was away it never heard, so they stay only if the staff's answer has them.
   */
  doubted: string[];
  /** Nothing of the board is missing here: a staff seat told it, or cleared it, since. */
  whole: boolean;
}

/** A participant as a receiver trusts it: the LiveKit identity and the role from its token. */
export interface Drawer {
  identity: string;
  role: JoinRole | null;
}

/** A message and who sent it (the local person for their own actions). */
export interface BoardInput {
  msg: BoardMessage;
  from: Drawer;
}

/** Someone asked for the board: what this viewer holds, and who is in the room. */
export interface BoardRequest {
  board: BoardState;
  me: Drawer;
  /** This viewer included. */
  room: readonly Drawer[];
  asker: string;
  /** How often it asked before without an answer. */
  tries?: number | undefined;
}

export type BoardPerms = Pick<BoardState, 'studentsCanDraw' | 'allowed'>;

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

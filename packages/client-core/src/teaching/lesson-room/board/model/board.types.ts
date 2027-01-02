import type { JoinRole } from '@ab/schedule';
import type { BoardMessage, BoardMessageType, Stroke } from '@ab/shared/board';

export interface BoardState {
  strokes: Stroke[];
  /** The teacher lets every family seat draw. */
  studentsCanDraw: boolean;
  /** The staff opened the board for everyone. */
  open: boolean;
  /** Family seats the staff allowed to draw, by identity. */
  allowed: string[];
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

export type MessageOf<T extends BoardMessageType> = Extract<BoardMessage, { t: T }>;

export type BoardPerms = Pick<BoardState, 'studentsCanDraw' | 'allowed'>;

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

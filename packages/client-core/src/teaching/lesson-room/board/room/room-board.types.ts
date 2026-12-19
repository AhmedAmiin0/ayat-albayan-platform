import type { Drawer } from '../model';
import type { BoardStore, BoardView } from '../store';
import type { BoardTransport } from './board-room.port';

export interface RoomBoardInput {
  /** This viewer: the LiveKit identity ('' until known) and the join's role. */
  me: Drawer;
  transport: BoardTransport;
  connected: boolean;
}

/** The board as this viewer sees it, with its actions on `store`. */
export interface RoomBoard extends BoardView {
  store: BoardStore;
  canDraw: boolean;
  /** Opens, closes and clears it, and lets one person draw (the staff). */
  canManage: boolean;
  /** Lets every student draw (the teacher, an admin). */
  canAllow: boolean;
}

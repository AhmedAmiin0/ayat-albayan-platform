export { boardReducer, shouldAnswerSync } from './board-reducer';
export { canAllowStudents, canDraw, canManageBoard } from './board-permissions';
export { strokeMessages, syncMessages } from './board-sync';
export {
  BOARD_SIZE,
  EMPTY_BOARD,
  ERASER_WIDTH,
  lastStrokeOf,
  normalize,
  PEN_WIDTH,
  round4,
  strokeId,
} from './board-state';
export type {
  BoardInput,
  BoardPerms,
  BoardState,
  Drawer,
  MessageOf,
  RectLike,
} from './board.types';

export { boardReducer, shouldAnswerSync } from './board-reducer';
export { canAllowStudents, canDraw, canManageBoard } from './board-permissions';
export { syncMessages } from './board-sync';
export { boardAnswer, heldBoard, tellBoard } from './board-answer';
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
  BoardRequest,
  BoardState,
  Drawer,
  RectLike,
} from './board.types';

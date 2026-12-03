import type { PointerEvent, RefObject } from 'react';
import type { BoardController } from '@ab/web-kit/classroom/board/use-board';

export interface WhiteboardProps {
  board: BoardController;
  /** Shared via canvas.captureStream. */
  canvasRef: RefObject<HTMLCanvasElement | null>;
}

export interface WhiteboardHandlers {
  down: (e: PointerEvent<HTMLCanvasElement>) => void;
  move: (e: PointerEvent<HTMLCanvasElement>) => void;
  up: () => void;
}

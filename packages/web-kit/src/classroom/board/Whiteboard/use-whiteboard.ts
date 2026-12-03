import { useRef, type PointerEvent } from 'react';
import { normalize } from '@ab/web-kit/classroom/board/model/model';
import { useBoardPaint } from '@ab/web-kit/classroom/board/use-board-paint';
import type { WhiteboardHandlers, WhiteboardProps } from './Whiteboard.types';

const pointOf = (e: PointerEvent<HTMLCanvasElement>) =>
  normalize({ x: e.clientX, y: e.clientY }, e.currentTarget.getBoundingClientRect());

/** Repaints the canvas on every stroke change and turns pointer events into pen strokes. */
export function useWhiteboard({ board, canvasRef }: WhiteboardProps): WhiteboardHandlers {
  const drawing = useRef(false);
  useBoardPaint(canvasRef, board.state.strokes);

  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!board.canDraw) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawing.current = true;
    board.pen.begin(...pointOf(e));
  };
  const move = (e: PointerEvent<HTMLCanvasElement>) => {
    if (drawing.current) board.pen.extend(...pointOf(e));
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    board.pen.end();
  };
  return { down, move, up };
}

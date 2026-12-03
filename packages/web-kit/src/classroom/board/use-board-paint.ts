import { useEffect, type RefObject } from 'react';
import { paintBoard, tokenColor } from './model/draw';
import { BOARD_SIZE, type Stroke } from './model/model';

/** Repaints the whole board canvas whenever the strokes change. */
export function useBoardPaint(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  strokes: readonly Stroke[],
): void {
  useEffect(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) paintBoard(ctx, strokes, { ...BOARD_SIZE, resolve: tokenColor });
  }, [strokes, canvasRef]);
}

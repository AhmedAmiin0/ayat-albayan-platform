import type { Stroke } from '@ab/shared/board';
import type { BoardState, RectLike } from './board.types';

export const EMPTY_BOARD: BoardState = {
  strokes: [],
  studentsCanDraw: false,
  open: false,
  allowed: [],
  doubted: [],
  whole: false,
};

/** The web canvas' pixel size (CSS scales it), also the size of the shared-board video: 16:9. */
export const BOARD_SIZE = { width: 1600, height: 900 } as const;

export const PEN_WIDTH = 0.004;
export const ERASER_WIDTH = 0.03;

const clamp01 = (n: number): number => Math.min(1, Math.max(0, n));

/** 4 decimals = 0.16 px on the 1600 px board: plenty, and keeps the messages small. */
export const round4 = (n: number): number => Math.round(clamp01(n) * 1e4) / 1e4;

const isEmpty = (rect: RectLike): boolean => rect.width <= 0 || rect.height <= 0;

/** A touch or pointer position on the drawn board → board coordinates (0–1, rounded). */
export function normalize(point: { x: number; y: number }, rect: RectLike): [number, number] {
  if (isEmpty(rect)) return [0, 0];
  return [round4((point.x - rect.left) / rect.width), round4((point.y - rect.top) / rect.height)];
}

/** The newest stroke this person drew (their undo target). */
export const lastStrokeOf = (strokes: readonly Stroke[], by: string): Stroke | undefined =>
  strokes.findLast((s) => s.by === by);

// A uniqueness tail, not a secret: Hermes has no crypto.randomUUID.
const tail = (): string => Math.random().toString(36).slice(2, 10).padEnd(8, '0');

/** Unique: identity + a local counter + a random tail (a rejoin resets the counter). */
export const strokeId = (by: string, seq: number): string => `${by}#${seq}.${tail()}`;

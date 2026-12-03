import { jsonText } from '@ab/core';
import { z } from 'zod';
import { PEN_COLORS, type BoardState, type Stroke } from './model';

/** The LiveKit data topic of the whiteboard (reliable). */
export const BOARD_TOPIC = 'board';

/**
 * - draw: a new stroke, or more points of one already seen (same id → the points are appended);
 * - sync-request: a late joiner asks; whoever has the board answers with `sync` (chunked).
 */
export type BoardMessage =
  | { t: 'draw'; stroke: Stroke }
  | { t: 'undo'; id: string }
  | { t: 'clear' }
  | { t: 'perm'; studentsCanDraw: boolean }
  | { t: 'open'; open: boolean }
  /** One guest may, or may no longer, draw. */
  | { t: 'allow'; who: string; allow: boolean }
  | { t: 'sync-request' }
  | { t: 'sync'; strokes: Stroke[]; studentsCanDraw: boolean; open: boolean; allowed: string[] };

const encoder = new TextEncoder();
const decoder = new TextDecoder();

export const encodeMessage = (msg: BoardMessage): Uint8Array => encoder.encode(JSON.stringify(msg));

/** A point coordinate or a pen width, as a share of the board. */
const unit = z.number().min(0).max(1);

const strokeSchema = z.object({
  id: z.string(),
  by: z.string(),
  color: z.enum(PEN_COLORS),
  width: unit,
  erase: z.boolean(),
  pts: z.array(unit).refine((pts) => pts.length % 2 === 0),
});

const messageSchema = jsonText(
  z.discriminatedUnion('t', [
    z.object({ t: z.literal('draw'), stroke: strokeSchema }),
    z.object({ t: z.literal('undo'), id: z.string() }),
    z.object({ t: z.literal('clear') }),
    z.object({ t: z.literal('perm'), studentsCanDraw: z.boolean() }),
    z.object({ t: z.literal('open'), open: z.boolean() }),
    z.object({ t: z.literal('allow'), who: z.string(), allow: z.boolean() }),
    z.object({ t: z.literal('sync-request') }),
    z.object({
      t: z.literal('sync'),
      strokes: z.array(strokeSchema),
      studentsCanDraw: z.boolean(),
      open: z.boolean(),
      // Absent (an older client) reads as nobody allowed by name.
      allowed: z.array(z.string()).default([]),
    }),
  ]),
);

/** Bytes from the data channel → a message, or null for anything malformed (never throws). */
export function decodeMessage(bytes: Uint8Array): BoardMessage | null {
  try {
    return messageSchema.safeParse(decoder.decode(bytes)).data ?? null;
  } catch {
    return null;
  }
}

/** Keeps every packet well under LiveKit's reliable-message limit. */
export const MAX_SYNC_BYTES = 12_000;

/** The strokes in batches of at most ~maxBytes each (a lone huge stroke goes alone). */
function chunkStrokes(strokes: readonly Stroke[], maxBytes: number): Stroke[][] {
  const chunks: Stroke[][] = [];
  let batch: Stroke[] = [];
  let size = 0;
  for (const stroke of strokes) {
    const bytes = JSON.stringify(stroke).length;
    if (batch.length > 0 && size + bytes > maxBytes) {
      chunks.push(batch);
      batch = [];
      size = 0;
    }
    batch.push(stroke);
    size += bytes;
  }
  if (batch.length > 0 || chunks.length === 0) chunks.push(batch);
  return chunks;
}

/** The whole board as `sync` messages of at most ~maxBytes each (an empty board still syncs). */
export function syncMessages(state: BoardState, maxBytes = MAX_SYNC_BYTES): BoardMessage[] {
  const flags = {
    studentsCanDraw: state.studentsCanDraw,
    open: state.open,
    allowed: state.allowed,
  };
  return chunkStrokes(state.strokes, maxBytes).map((strokes): BoardMessage => ({
    t: 'sync',
    strokes,
    ...flags,
  }));
}

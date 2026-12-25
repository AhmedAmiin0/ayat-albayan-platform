import { z } from 'zod';

/** The LiveKit data topic of the whiteboard (reliable). */
export const BOARD_TOPIC = 'board';

/** Keeps every sync packet well under LiveKit's reliable-message limit. */
export const BOARD_SYNC_MAX_BYTES = 12_000;

/** Pen colours are theme token names: each viewer resolves them in its own theme. */
export const PEN_COLORS = ['ink', 'lapis', 'cinnabar', 'saffron', 'gold'] as const;
export const penColor = z.enum(PEN_COLORS);
export type PenColor = z.infer<typeof penColor>;

/** Board coordinates and widths are fractions of the fixed 16:9 board, so every screen agrees. */
const unit = z.number().min(0).max(1);

/** `pts` is flat ([x0, y0, x1, y1, …]); `by` is the author's identity: only they may undo it. */
export const boardStroke = z.object({
  id: z.string(),
  by: z.string(),
  color: penColor,
  width: unit,
  erase: z.boolean(),
  pts: z.array(unit).refine((pts) => pts.length % 2 === 0),
});
export type Stroke = z.infer<typeof boardStroke>;

/**
 * The wire format the web room has sent since the board shipped: open rooms keep working, so
 * unknown keys are dropped rather than refused, and a sync from an older client without
 * `allowed` reads as nobody allowed by name. A `draw` with a known id appends its points.
 */
export const boardMessage = z.discriminatedUnion('t', [
  z.object({ t: z.literal('draw'), stroke: boardStroke }),
  z.object({ t: z.literal('undo'), id: z.string() }),
  z.object({ t: z.literal('clear') }),
  z.object({ t: z.literal('perm'), studentsCanDraw: z.boolean() }),
  z.object({ t: z.literal('open'), open: z.boolean() }),
  z.object({ t: z.literal('allow'), who: z.string(), allow: z.boolean() }),
  // `tries`: how often this board was asked for before without an answer (docs/82 §4).
  z.object({ t: z.literal('sync-request'), tries: z.number().int().min(0).optional() }),
  z.object({
    t: z.literal('sync'),
    strokes: z.array(boardStroke),
    studentsCanDraw: z.boolean(),
    open: z.boolean(),
    allowed: z.array(z.string()).optional().default([]),
    // The sender may lack some strokes: the receiver keeps its own beside these.
    partial: z.boolean().optional(),
  }),
]);
export type BoardMessage = z.output<typeof boardMessage>;
export type BoardMessageType = BoardMessage['t'];

import {
  BROADCAST_OUTCOMES,
  broadcastOutcomeSchema,
  broadcastStateSchema,
  type BroadcastOutcome,
} from '@ab/shared';
import { z } from 'zod';
import type { BroadcastOutcomePart } from './crm-broadcast-style.types';

const glyphSchema = z.enum(['fill', 'half', 'hollow', 'struck']);
const toneSchema = z.enum(['ok', 'act', 'bad', 'neutral']);

/** Each state's chip: running and done are calm, held needs a look, a cancelled one is struck. */
export const BROADCAST_STATE_STYLE = z
  .record(broadcastStateSchema, z.object({ tone: toneSchema, glyph: glyphSchema }))
  .readonly()
  .decode({
    draft: { tone: 'neutral', glyph: 'hollow' },
    scheduled: { tone: 'neutral', glyph: 'half' },
    running: { tone: 'ok', glyph: 'half' },
    paused: { tone: 'neutral', glyph: 'half' },
    held: { tone: 'act', glyph: 'half' },
    done: { tone: 'ok', glyph: 'fill' },
    cancelled: { tone: 'neutral', glyph: 'struck' },
  });

/** Each outcome's shape and, for a failed or uncertain row only, its attention flag. */
const OUTCOME_LOOK = z
  .record(
    broadcastOutcomeSchema,
    z.object({ glyph: glyphSchema, flag: z.enum(['act', 'bad']).nullable() }),
  )
  .readonly()
  .decode({
    waiting: { glyph: 'hollow', flag: null },
    queued: { glyph: 'hollow', flag: null },
    sent: { glyph: 'half', flag: null },
    delivered: { glyph: 'half', flag: null },
    read: { glyph: 'fill', flag: null },
    failed: { glyph: 'struck', flag: 'bad' },
    uncertain: { glyph: 'half', flag: 'act' },
    left_out: { glyph: 'hollow', flag: null },
    stopped: { glyph: 'struck', flag: null },
  });

/** The outcome counts in their fixed order with each one's look; `label` is the app's word. */
export function broadcastOutcomeParts(
  counts: Partial<Record<BroadcastOutcome, number>>,
  label: (outcome: BroadcastOutcome) => string,
): BroadcastOutcomePart[] {
  return BROADCAST_OUTCOMES.map((key) => {
    const look = OUTCOME_LOOK[key];
    return {
      key,
      label: label(key),
      value: counts[key] ?? 0,
      glyph: look.glyph,
      ...(look.flag ? { flag: look.flag } : {}),
    };
  });
}

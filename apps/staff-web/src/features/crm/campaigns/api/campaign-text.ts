import type { Glyph, Tone } from '@ab/money';
import {
  BROADCAST_OUTCOMES,
  type BroadcastOutcome,
  type BroadcastState,
  broadcastStateSchema,
  broadcastOutcomeSchema,
} from '@ab/shared';
import { t } from '@ab/web-kit';
import { z } from 'zod';

const glyphSchema = z.enum(['fill', 'half', 'hollow', 'struck']) satisfies z.ZodType<Glyph>;
const toneSchema = z.enum(['ok', 'act', 'bad', 'neutral']) satisfies z.ZodType<Tone>;
const styleSchema = z.object({ tone: toneSchema, glyph: glyphSchema });

/** Each state's chip: running and done are calm, held needs a look, a cancelled one is struck. */
export const STATE_STYLE = z
  .record(broadcastStateSchema, styleSchema)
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

/** Each outcome's place in the bar: failed and uncertain leave the neutral inks. */
const OUTCOME_GLYPH = z.record(broadcastOutcomeSchema, glyphSchema).readonly().decode({
  waiting: 'hollow',
  queued: 'hollow',
  sent: 'half',
  delivered: 'half',
  read: 'fill',
  failed: 'struck',
  uncertain: 'half',
  left_out: 'hollow',
  stopped: 'struck',
});

/** Only a failed or uncertain row leaves the neutral inks. */
const FLAGS = z
  .record(broadcastOutcomeSchema, z.enum(['act', 'bad']).nullable())
  .readonly()
  .decode({
    waiting: null,
    queued: null,
    sent: null,
    delivered: null,
    read: null,
    failed: 'bad',
    uncertain: 'act',
    left_out: null,
    stopped: null,
  });

export const stateWord = (state: BroadcastState): string => t.crm.campaigns.states[state];

export const stateStyle = (state: BroadcastState) => STATE_STYLE[state];

/** The outcome counts as the stacked bar's segments, in their fixed order. */
export function outcomeSegments(counts: Partial<Record<BroadcastOutcome, number>>) {
  return BROADCAST_OUTCOMES.map((key) => ({
    key,
    label: t.crm.campaigns.outcomes[key],
    value: counts[key] ?? 0,
    glyph: OUTCOME_GLYPH[key],
    ...(FLAGS[key] ? { flag: FLAGS[key] } : {}),
  }));
}

/** «سيصل إلى {n} · ويُستبعد {m}». */
export const reachText = (total: number, leftOut: Partial<Record<string, number>>): string =>
  t.crm.campaigns.reach
    .replace('{n}', String(total))
    .replace('{m}', String(Object.values(leftOut).reduce<number>((a, b) => a + (b ?? 0), 0)));

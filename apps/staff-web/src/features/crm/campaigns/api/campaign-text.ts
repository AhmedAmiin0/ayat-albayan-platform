import { BROADCAST_STATE_STYLE, broadcastOutcomeParts } from '@ab/client-core';
import type { BroadcastOutcome, BroadcastState } from '@ab/shared';
import { t } from '@ab/web-kit';

export const stateWord = (state: BroadcastState): string => t.crm.campaigns.states[state];

export const stateStyle = (state: BroadcastState) => BROADCAST_STATE_STYLE[state];

/** The outcome counts as the stacked bar's segments, in their fixed order. */
export const outcomeSegments = (counts: Partial<Record<BroadcastOutcome, number>>) =>
  broadcastOutcomeParts(counts, (key) => t.crm.campaigns.outcomes[key]);

/** The reach line (reaches n, leaves out m). */
export const reachText = (total: number, leftOut: Partial<Record<string, number>>): string =>
  t.crm.campaigns.reach
    .replace('{n}', String(total))
    .replace('{m}', String(Object.values(leftOut).reduce<number>((a, b) => a + (b ?? 0), 0)));

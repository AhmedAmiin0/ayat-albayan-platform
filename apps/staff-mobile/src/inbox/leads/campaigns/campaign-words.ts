import { BROADCAST_STATE_STYLE, broadcastOutcomeParts } from '@ab/client-core';
import type { BroadcastRow } from '@ab/shared';
import { t } from '@ab/mobile-kit';

/** A campaign's state chip in words and look. */
export const stateChip = (row: Pick<BroadcastRow, 'state'>) => ({
  label: t.crm.campaigns.states[row.state],
  ...BROADCAST_STATE_STYLE[row.state],
});

/** The outcomes with a count, as «word: n» lines in their fixed order. */
export const outcomeLines = (row: Pick<BroadcastRow, 'outcomes'>) =>
  broadcastOutcomeParts(row.outcomes, (key) => t.crm.campaigns.outcomes[key]).filter(
    (p) => p.value > 0,
  );

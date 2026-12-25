import type { BroadcastOutcome } from '@ab/shared';

/** One outcome count with its look, as broadcastOutcomeParts gives it. */
export interface BroadcastOutcomePart {
  key: BroadcastOutcome;
  label: string;
  value: number;
  glyph: 'fill' | 'half' | 'hollow' | 'struck';
  flag?: 'act' | 'bad';
}

import type { AyahRange } from '../part';

export interface DrawPlan {
  ranges: readonly AyahRange[];
  count: number;
  seed: number;
  /** Heard last time: drawn again only where nothing else is left. */
  avoid?: readonly AyahRange[];
}

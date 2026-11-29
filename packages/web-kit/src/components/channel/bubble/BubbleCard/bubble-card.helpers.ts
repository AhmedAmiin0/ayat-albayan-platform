import type { ChannelMessageView } from '@ab/shared';

export const SHAPE = 'grid max-w-[85%] gap-1 rounded-lg border px-3 py-2 text-sm';

/** A flashed original (a tapped quote) rings for a moment. */
export const FLASH =
  'transition-shadow duration-(--duration-quick) group-data-[flash]:ring-2 ring-lapis';

/** The bubble's own look: dashed once deleted, the brand wash for mine, raised for the others'. */
export const toneOf = (m: ChannelMessageView): string => {
  if (m.deleted) return 'border-dashed border-rule bg-transparent';
  return m.mine ? 'border-lapis/25 bg-accent' : 'border-rule bg-raised';
};

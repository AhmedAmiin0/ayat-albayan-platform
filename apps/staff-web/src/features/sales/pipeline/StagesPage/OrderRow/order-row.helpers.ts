/** A pipeline's name is a level 2 heading, its stages' level 3, so a screen reader walks them. */
export const ORDER_HEADINGS = {
  2: { tag: 'h2', size: 'font-semibold' },
  3: { tag: 'h3', size: 'text-sm' },
} as const;

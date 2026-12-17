// docs/07 §6 Card: the one raised surface on the margin, a 1px rule, a 12px radius and the page
// hairline shadow. Padding varies by use, so it comes in `className`. Never a card in a card: a
// part inside one is a divider or a sunk block.
export const cardClass = 'rounded-lg border border-rule bg-raised shadow-page';

/** A card the whole of which is one tap: pressed feedback (motion.css) and a hover edge. */
export const pressableClass =
  'ab-press cursor-pointer text-start hover:border-rule-strong hover:bg-sunk/60 ' +
  'transition-[transform,background-color,border-color] duration-(--duration-press) ease-ink';

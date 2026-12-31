import { shape, space, type } from '../../../../theme';

/** Both parts of the card, one under the other. */
export const cardSide = { marginHorizontal: space[2], paddingHorizontal: space[3] };

/** Keeps a line of one row over its least height: a hair under it the rows below stop shrinking. */
const ROUNDING = 1;

/**
 * The part with the line takes 30 % of the room at most and never gets lower than one line or than
 * the cross beside it; the share rows give way before it. The round buttons still leave the screen
 * where the least heights of all parts are more than the window has: on a small phone with a
 * request and the ring button from text at 1.3, in English at 1.15, and at any size after an
 * unanswered ring (docs/35 §3).
 */
export const lineBox = (fontScale: number) => ({
  paddingTop: space[3],
  paddingBottom: ROUNDING,
  maxHeight: '30%' as const,
  minHeight: space[3] + Math.max(shape.control.touch, type.lineHeight(type.size.sm) * fontScale),
});

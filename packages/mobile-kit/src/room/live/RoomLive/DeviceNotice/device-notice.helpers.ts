import { shape, space, type } from '../../../../theme';

/** Both parts of the card, one under the other. */
export const cardSide = { marginHorizontal: space[2], paddingHorizontal: space[3] };

/**
 * The part with the line takes 30 % of the room at most and never gets lower than one line or than
 * the cross beside it. In a full teacher's room on a small phone the people can lose their part
 * from text at 1.3, and with a request, at 2, the round buttons can leave the screen.
 */
export const lineBox = (fontScale: number) => ({
  paddingTop: space[3],
  maxHeight: '30%' as const,
  minHeight: space[3] + Math.max(shape.control.touch, type.lineHeight(type.size.sm) * fontScale),
});

import { shape, type } from '../../../theme';

export const TITLE = type.size.sm;
export const HINT = type.size.xs;
/** The dots and the badge sit in a box one title line high, so they centre on the first line. */
export const LINE = type.lineHeight(TITLE);

export const CARD = {
  marginTop: 12,
  borderRadius: shape.radius.lg,
  paddingVertical: 9,
  paddingHorizontal: 14,
  flexDirection: 'row',
  gap: 10,
} as const;

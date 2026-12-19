import { shape, space, type } from '../../../../theme';

/** One line is the 44pt touch height: the 16pt text's line plus this padding above and below. */
export const GROWING_PAD = {
  x: space[3],
  y: (shape.control.touch - type.lineHeight(type.size.base)) / 2,
} as const;

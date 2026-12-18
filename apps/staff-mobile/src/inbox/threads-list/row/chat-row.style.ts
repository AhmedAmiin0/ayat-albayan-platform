import { shape, space } from '@ab/mobile-kit';
import { z } from 'zod';

export const rowDensitySchema = z.enum(['roomy', 'compact']);

const rowFrameSchema = z.object({
  minHeight: z.number(),
  gap: z.number(),
  paddingVertical: z.number(),
});

/** The board's density switch: the frame of a roomy and of a compact chat row. */
export const ROW_DENSITY = z
  .record(rowDensitySchema, rowFrameSchema)
  .readonly()
  .decode({
    roomy: { minHeight: shape.row.roomy, gap: space[3], paddingVertical: space[3] },
    compact: { minHeight: shape.row.compact, gap: space[2], paddingVertical: space[1] },
  });

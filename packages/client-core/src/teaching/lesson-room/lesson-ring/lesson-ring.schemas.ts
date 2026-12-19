import { ringStatusSchema } from '@ab/shared';
import { z } from 'zod';

export const RING_BUTTON_KINDS = ['ring', 'ringing', 'spent', 'in_room', 'hidden'] as const;
export const ringButtonKindSchema = z.enum(RING_BUTTON_KINDS);
export type RingButtonKind = z.infer<typeof ringButtonKindSchema>;

/** What came of the pair's last ring; a ring still going shows no chip. */
export const ringChipSchema = ringStatusSchema.exclude(['ringing']);
export type RingChip = z.infer<typeof ringChipSchema>;

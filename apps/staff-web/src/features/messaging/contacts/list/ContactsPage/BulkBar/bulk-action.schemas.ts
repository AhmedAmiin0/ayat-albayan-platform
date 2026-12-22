import { z } from 'zod';

/** The bulk bar's actions in board order; the broadcast is not one of them (phase 6). */
export const BULK_ACTIONS = ['addTag', 'removeTag', 'assign', 'list', 'merge'] as const;
export const bulkActionSchema = z.enum(BULK_ACTIONS);
export type BulkAction = z.infer<typeof bulkActionSchema>;

/** The actions that pick one value and apply it to every picked contact. */
export const pickActionSchema = bulkActionSchema.exclude(['merge']);
export type PickAction = z.infer<typeof pickActionSchema>;

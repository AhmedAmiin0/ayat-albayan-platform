import { z } from 'zod';

export const payoutActionSchema = z.enum(['approve', 'pay', 'reopen', 'unpay', 'receipt']);
export type PayoutAction = z.infer<typeof payoutActionSchema>;

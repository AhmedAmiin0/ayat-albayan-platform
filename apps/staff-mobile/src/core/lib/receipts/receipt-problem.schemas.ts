import { z } from 'zod';

/** Why a picked file is refused on the phone, before any upload. */
export const receiptProblemSchema = z.enum(['not_pdf', 'too_large']);
export type ReceiptProblem = z.infer<typeof receiptProblemSchema>;

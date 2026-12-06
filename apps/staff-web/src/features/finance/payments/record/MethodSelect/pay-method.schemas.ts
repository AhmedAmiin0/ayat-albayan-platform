import { PAYMENT_METHODS } from '@ab/catalog';
import { z } from 'zod';

/** The manual methods a staff form offers; a select's value is read back through it. */
export const payMethodSchema = z.enum(PAYMENT_METHODS);
export type PayMethod = z.infer<typeof payMethodSchema>;

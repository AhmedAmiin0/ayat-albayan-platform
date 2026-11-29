import { originalOfLink } from '@ab/money';
import type { LinkOriginal } from '@ab/shared';
import { z } from 'zod';
import type { LinkRow } from './payment-links.repo';

const sourceSchema = z.object({ converted_from: z.unknown() });

const stored = (row: LinkRow): LinkOriginal | null =>
  row.original_amount !== null && row.original_currency !== null
    ? { amount: row.original_amount, currency: row.original_currency }
    : null;

const derived = (row: LinkRow): LinkOriginal | null => {
  const source = sourceSchema.safeParse(row.subscription?.price_source);
  return source.success && row.currency === 'SAR'
    ? originalOfLink({ charged: row.amount, converted: source.data.converted_from })
    : null;
};

/**
 * What the family was quoted for a link charged in SAR: the stored original, else, for a link made
 * before it was stored, the package's own price when the charge is exactly its equivalent. null
 * otherwise: an amount is never guessed.
 */
export const linkOriginal = (row: LinkRow): LinkOriginal | null => stored(row) ?? derived(row);

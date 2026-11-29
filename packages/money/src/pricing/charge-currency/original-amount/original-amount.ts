import { z } from 'zod';
import { CURRENCY_ISOS } from '../../currency';
import { sarEquivalent } from '../charge-currency';
import type { OriginalAmount, OriginalInput } from './original-amount.types';

const convertedSchema = z.object({
  currency: z.enum(CURRENCY_ISOS),
  price: z.number().optional(),
  quote: z.object({ afterDiscount: z.number() }).optional(),
});

type Converted = z.infer<typeof convertedSchema>;

const asAsked = (asked: OriginalAmount | undefined, currency: string): OriginalAmount | null =>
  asked?.currency === currency ? { amount: asked.amount, currency } : null;

function asPackagePrice(source: Converted, charged: number): OriginalAmount | null {
  const price = source.quote?.afterDiscount ?? source.price;
  return price !== undefined && sarEquivalent(price, source.currency) === charged
    ? { amount: price, currency: source.currency }
    : null;
}

/**
 * What the family was quoted in the package's own currency for a link charged in SAR. The asked
 * amount is exact when it is in that currency; otherwise only the package's own price is returned,
 * and only when the charge is exactly its equivalent. Never a guessed inverse of a discount.
 */
export function originalOfLink({
  charged,
  converted,
  asked,
}: OriginalInput): OriginalAmount | null {
  const parsed = convertedSchema.safeParse(converted);
  return parsed.success
    ? (asAsked(asked, parsed.data.currency) ?? asPackagePrice(parsed.data, charged))
    : null;
}

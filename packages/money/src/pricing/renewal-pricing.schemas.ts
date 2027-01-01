import { z } from 'zod';
import {
  CUSTOM_COUNT_MAX,
  CUSTOM_COUNT_MIN,
  DISCOUNT_MAX,
  PACKAGE_IDS,
  WEEKLY_DURATIONS,
} from './catalog';
import { durationsOf } from './durations';
import { SITE_COUNTRIES } from './currency';

const fields = z.object({
  pkg: z.enum([...PACKAGE_IDS, 'custom']),
  count: z.int().min(CUSTOM_COUNT_MIN).max(CUSTOM_COUNT_MAX),
  /** null = the last package had a length that is not sold: a person picks one. */
  duration: z.literal(WEEKLY_DURATIONS).nullable().catch(null),
  discount: z.number().min(0).max(DISCOUNT_MAX),
  country: z.enum([...SITE_COUNTRIES, '']),
});
export type RenewalPricing = z.infer<typeof fields>;

const soldAt = ({ pkg, duration }: RenewalPricing): boolean =>
  durationsOf(pkg).some((sold) => sold === duration);

/**
 * A renewal's calculator inputs; `country` '' is the guardian's country (the API's default). A
 * length this build does not sell the package at is read as none, so a later one refuses no page.
 */
export const renewalPricingSchema = fields.overwrite((read) => ({
  ...read,
  duration: soldAt(read) ? read.duration : null,
}));

import { clientRequestId, id, instant, optionalText } from '@ab/core';
import { priceTableSchema } from '@ab/money';
import { z } from 'zod';

// Versioned price lists (docs/71 Part 4). A version is published once and never edited or
// deleted: a new version copies the current table on the client and publishes it as the next one.

export const priceListVersionSchema = z.object({
  id: id(),
  version: z.int().positive(),
  data: priceTableSchema,
  published_at: instant,
  created_by: id().nullable(),
  note: z.string().nullable(),
});
export type PriceListVersion = z.infer<typeof priceListVersionSchema>;

/** GET /price-lists: newest first; the first one is the current version. */
export const priceListVersionsSchema = z.object({ versions: z.array(priceListVersionSchema) });
export type PriceListVersions = z.infer<typeof priceListVersionsSchema>;

/**
 * POST /price-lists: the next version; a retry of the same form returns the one it made.
 * `basedOn` is the version the draft copied: when another was published since, 409
 * price_list_stale, so a draft never undoes a newer version.
 */
export const publishPriceListSchema = z.object({
  data: priceTableSchema,
  note: optionalText,
  clientRequestId,
  basedOn: id(),
});
export type PublishPriceList = z.output<typeof publishPriceListSchema>;
export type PublishPriceListInput = z.input<typeof publishPriceListSchema>;

/** A version by its id and number. */
export const priceListRefSchema = z.object({ id: id(), version: z.int().positive() });
export type PriceListRef = z.infer<typeof priceListRefSchema>;

export const studentParams = z.object({ studentId: id() });

/** GET /students/:studentId/price-plan: the pinned version (null before a first package). */
export const studentPricePlanSchema = z.object({
  student_id: id(),
  pinned: priceListRefSchema.nullable(),
  current: priceListRefSchema,
});
export type StudentPricePlan = z.infer<typeof studentPricePlanSchema>;

/** PUT /students/:studentId/price-plan: the admin plan change, audited. */
export const changePricePlanSchema = z.object({ priceListId: id() });
export type ChangePricePlan = z.output<typeof changePricePlanSchema>;

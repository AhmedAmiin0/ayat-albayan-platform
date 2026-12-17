import { z } from 'zod';
import { MONTHLY, TIERS, WEEKLY, type Tier } from '../catalog';

// One published price list (docs/71 Part 4): only the SAR base prices change between versions.
// Lesson counts and the package set stay the catalog's, so schedules, bookings and the lesson
// counts a phone bundle reads keep meaning the same package in every version.

/** A whole SAR amount: the site never shows halalas. */
const sar = z.int().positive();
const bases = { 30: sar, 45: sar, 60: sar };
const mark = z.literal(true).optional();

const tierOf = (t: Tier) =>
  z.object({
    id: z.literal(t.id),
    lessons: z.literal(t.lessons),
    base: z.object(bases),
    popular: mark,
    featured: mark,
  });

const [starter, standard, premium, bulk] = TIERS;

export const priceTableSchema = z.object({
  tiers: z.tuple([tierOf(starter), tierOf(standard), tierOf(premium), tierOf(bulk)]),
  weekly: z.object({
    lessons: z.literal(WEEKLY.lessons),
    duration: z.literal(WEEKLY.duration),
    base: z.object({ ...bases, 90: sar }),
  }),
  monthly: z.object({ lessons: z.literal(MONTHLY.lessons), base: z.object(bases) }),
});
export type PriceTable = z.infer<typeof priceTableSchema>;

// One calculator result (docs/08 §3): package or custom count → price in the guardian's currency.
import {
  basePrice,
  lessonsOf,
  TIERS,
  WEEKLY,
  type PackageId,
  type PricedPackage,
  type PricingDuration,
  type Tier,
} from '../catalog';
import { currencyForCountry, siteCountry, type CurrencyIso, type SiteCountry } from '../currency';
import { customBase, priceIn, roundCents, starterRateBase } from '../price';
import { roundPrice } from './rounding';
import type { Rounding } from './rounding.schemas';

/** A package at a length it is sold at, or a custom lesson count (1–60), never both. */
export type QuotePackage =
  | (PricedPackage & { count?: undefined })
  | { tier?: undefined; count: number; duration: PricingDuration };

export type QuoteOptions = QuotePackage & {
  country?: string | null | undefined;
  students: number;
  /** Percent, 0–100 (the site's pills or its free field). */
  discount: number;
  /** SAR→USD; required when the country is quoted in USD. */
  usdRate?: number | undefined;
  /** How afterDiscount reaches a whole unit; absent is nearest, the price a package is sold at. */
  rounding?: Rounding | undefined;
};

export interface Quote {
  package: PackageId | 'custom';
  lessons: number;
  /** Minutes per lesson, as requested. */
  duration: number;
  /** One of the site's countries, or null (quoted in USD). */
  country: SiteCountry | null;
  currency: CurrencyIso;
  /** Package price for one student. */
  price: number;
  students: number;
  /** price × students. */
  total: number;
  discount: number;
  /** total × (1 − discount%) as a whole unit: nearest, unless the quote asked for up or down. */
  afterDiscount: number;
  /** One student's price per lesson after the discount, 2 decimals max (rounded like the site). */
  perLesson: number;
  /** Featured (bulk) tier only: the same lessons at the starter rate, and the saving vs it. */
  insteadOf: number | null;
  savingsPct: number | null;
  popular: boolean;
  featured: boolean;
}

function packageOf(o: QuoteOptions): { id: Quote['package']; lessons: number; base: number } {
  if (o.tier !== undefined) return { id: o.tier, lessons: lessonsOf(o.tier), base: basePrice(o) };
  return { id: 'custom', lessons: o.count, base: customBase(o.count, o.duration) };
}

/** The featured tier's lessons at the starter rate; never weekly, so never 90 minutes. */
function starterBaseOf(o: QuoteOptions, tier: Tier | undefined): number | null {
  if (o.tier === WEEKLY.id || !tier?.featured) return null;
  return starterRateBase(tier.lessons, o.duration);
}

export function quote(o: QuoteOptions): Quote {
  const { id, lessons, base } = packageOf(o);
  const at = { country: o.country, usdRate: o.usdRate };
  const price = priceIn({ base, ...at });
  const total = price * o.students;
  const keep = 1 - o.discount / 100;
  const tier: Tier | undefined = TIERS.find((t) => t.id === id);
  const starter = starterBaseOf(o, tier);
  const insteadOf = starter === null ? null : priceIn({ base: starter, ...at });
  return {
    package: id,
    lessons,
    duration: o.duration,
    country: siteCountry(o.country),
    currency: currencyForCountry(o.country).iso,
    price,
    students: o.students,
    total,
    discount: o.discount,
    afterDiscount: roundPrice(total * keep, o.rounding),
    perLesson: roundCents((price * keep) / lessons),
    insteadOf,
    savingsPct: insteadOf === null ? null : Math.round((1 - price / insteadOf) * 100),
    popular: tier?.popular === true,
    featured: tier?.featured === true,
  };
}

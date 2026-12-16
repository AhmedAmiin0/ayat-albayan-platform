// One calculator result (docs/08 §3): package or custom count → price in the guardian's currency.
import {
  lessonsOf,
  WEEKLY,
  type PackageId,
  type PricedPackage,
  type PricingDuration,
} from '../catalog';
import { basePrice, type PriceTable } from '../price-table';
import { currencyForCountry, siteCountry, type CurrencyIso, type SiteCountry } from '../currency';
import { customBase, priceIn, roundCents, starterRateBase } from '../price';
import { roundPrice } from './rounding';
import type { Rounding } from './rounding.schemas';

/** A package at a length it is sold at, or a custom lesson count (1–60), never both. */
export type QuotePackage =
  | (PricedPackage & { count?: undefined })
  | { tier?: undefined; count: number; duration: PricingDuration };

export type QuoteOptions = QuotePackage & {
  /** The price version this quote reads: the student's pinned one, else the current one. */
  table: PriceTable;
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
  if (o.tier !== undefined) {
    return { id: o.tier, lessons: lessonsOf(o.tier), base: basePrice(o.table, o) };
  }
  return { id: 'custom', lessons: o.count, base: customBase(o.table, o.count, o.duration) };
}

/** The featured tier's lessons at the starter rate; never weekly, so never 90 minutes. */
function starterBaseOf(o: QuoteOptions, tier: QuotedTier | undefined): number | null {
  if (o.tier === WEEKLY.id || !tier?.featured) return null;
  return starterRateBase(o.table, tier.lessons, o.duration);
}

type QuotedTier = PriceTable['tiers'][number];

/** The tier a quote is for; weekly, monthly and a custom count have none. */
const quotedTier = (o: QuoteOptions, id: Quote['package']): QuotedTier | undefined =>
  o.table.tiers.find((t) => t.id === id);

export function quote(o: QuoteOptions): Quote {
  const { id, lessons, base } = packageOf(o);
  const at = { country: o.country, usdRate: o.usdRate };
  const price = priceIn({ base, ...at });
  const total = price * o.students;
  const keep = 1 - o.discount / 100;
  const tier = quotedTier(o, id);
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

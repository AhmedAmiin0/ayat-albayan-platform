import type { PriceTable } from '@ab/money';
import type { PublicPricing } from './public-pricing.schemas';

/** The monthly package is five lessons a week (the site's RA). */
const MONTHLY_DAYS_PER_WEEK = 5;

type Bases = PriceTable['monthly']['base'];
type PublishedTable = Pick<PublicPricing, 'version' | 'published_at'> & { data: PriceTable };

const sarBases = (b: Bases): PublicPricing['monthly']['base'] => ({
  '30': b[30],
  '45': b[45],
  '60': b[60],
});

const tierOf = (t: PriceTable['tiers'][number]): PublicPricing['tiers'][number] => ({
  id: t.id,
  sessions: t.lessons,
  ...(t.popular ? { popular: true } : {}),
  ...(t.featured ? { featured: true } : {}),
  base: sarBases(t.base),
});

/** One published price list as the website reads it; weekly is its own 90-minute price. */
export function publicPricingOf({ version, published_at, data }: PublishedTable): PublicPricing {
  const { weekly, monthly } = data;
  return {
    version,
    published_at,
    tiers: data.tiers.map(tierOf),
    weekly: { sessions: weekly.lessons, minutes: weekly.duration, base: weekly.base[90] },
    monthly: {
      sessions: monthly.lessons,
      daysPerWeek: MONTHLY_DAYS_PER_WEEK,
      base: sarBases(monthly.base),
    },
  };
}

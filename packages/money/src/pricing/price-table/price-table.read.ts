import type { PricedPackage, PricingDuration, Tier } from '../catalog';
import type { PriceTable } from './price-table.schemas';

type TierId = Tier['id'];
type Bases = Readonly<Record<PricingDuration, number>>;

/** A tier of this version; the schema's tuple holds all four, so the lookup always finds one. */
export function tierOf(table: PriceTable, id: TierId): PriceTable['tiers'][number] {
  const byId = Object.fromEntries(table.tiers.map((t) => [t.id, t]));
  return byId[id] ?? table.tiers[0];
}

const basesOf = (table: PriceTable, id: Exclude<PricedPackage['tier'], 'weekly'>): Bases =>
  id === 'monthly' ? table.monthly.base : tierOf(table, id).base;

/** Site xA: the SAR base of a package for a duration, in this version. */
export function basePrice(table: PriceTable, p: PricedPackage): number {
  return p.tier === 'weekly' ? table.weekly.base[p.duration] : basesOf(table, p.tier)[p.duration];
}

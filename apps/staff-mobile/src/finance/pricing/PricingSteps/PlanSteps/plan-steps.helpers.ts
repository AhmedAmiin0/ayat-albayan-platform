import { t, type FilterPill } from '@ab/mobile-kit';
import type { PlanChoice } from '@/finance/pricing/selection';

const p = t.pricing;

const BY_FREQUENCY = ['weekly', 'starter', 'standard', 'premium', 'monthly', 'bulk'] as const;
export const PLANS: readonly FilterPill<PlanChoice>[] = [
  ...BY_FREQUENCY.map((id) => ({ value: id, label: p.frequencies[id] })),
  { value: 'custom', label: p.customLabel },
];

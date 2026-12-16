import { durationAfterSwitch, durationsOf, type PackageId } from '@ab/money';
import { t } from '@ab/web-kit';
import type { Selection } from '@/features/finance/pricing/api';

type Pkg = Selection['pkg'];

/** The lengths a package is sold at: weekly alone has 90 minutes. */
export const durationOptions = (pkg: Pkg) =>
  durationsOf(pkg).map((d) => ({ value: String(d), label: t.pricing.durations[d] }));

/** The site's frequency order: once a week up to every day. */
const FREQUENCY_ORDER: readonly PackageId[] = [
  'weekly',
  'starter',
  'standard',
  'premium',
  'monthly',
  'bulk',
];
export const PACKAGE_OPTIONS = [
  ...FREQUENCY_ORDER.map((id) => ({ value: id, label: t.pricing.frequencies[id] })),
  { value: 'custom' as const, label: t.pricing.customLabel },
];

/** A new package, with a length it is sold at: weekly opens on 90 (docs/08 §2). */
export const packagePatch = (pkg: Pkg, duration: Selection['duration']) => ({
  pkg,
  duration: durationAfterSwitch({ to: pkg, duration }),
});

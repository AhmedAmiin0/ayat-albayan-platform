import type { PriceListRef, StudentPricePlan } from '@ab/shared';
import { t } from '@ab/web-kit';
import { versionText } from '@/features/finance/price-versions/version-text';

/** A version by its number, or «not pinned yet» before the student's first package. */
export const planVersionLabel = (ref: PriceListRef | null): string =>
  ref === null ? t.priceVersions.plan.notPinned : versionText(t.priceVersions.version, ref.version);

/** The section's two lines, and whether the student has no version yet (it gets a hint). */
export const planLabels = (plan: StudentPricePlan | null) => ({
  pinned: planVersionLabel(plan?.pinned ?? null),
  latest: planVersionLabel(plan?.current ?? null),
  unpinned: plan?.pinned === null,
});

import type { PriceListRef } from '@ab/shared';
import { t } from '@ab/web-kit';
import { versionText } from '@/features/finance/price-versions/version-text';

/** A version by its number, or «not pinned yet» before the student's first package. */
export const planVersionLabel = (ref: PriceListRef | null): string =>
  ref === null ? t.priceVersions.plan.notPinned : versionText(t.priceVersions.version, ref.version);

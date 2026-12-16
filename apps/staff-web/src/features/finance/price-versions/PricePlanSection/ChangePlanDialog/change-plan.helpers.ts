import type { PriceListVersions } from '@ab/shared';
import { t } from '@ab/web-kit';
import { publishedLine, versionText } from '@/features/finance/price-versions/version-text';
import type { VersionOption } from './ChangePlanDialog.types';

/** Every version newest first, each with its publish day so the admin knows which is which. */
export const versionOptions = (data: PriceListVersions | undefined): VersionOption[] =>
  (data?.versions ?? []).map((v) => ({
    value: v.id,
    label: `${versionText(t.priceVersions.version, v.version)} · ${publishedLine(v)}`,
  }));

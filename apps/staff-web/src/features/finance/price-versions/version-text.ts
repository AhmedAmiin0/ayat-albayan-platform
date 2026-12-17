import type { PriceListVersion } from '@ab/shared';
import { t } from '@ab/web-kit';
import { formatDate } from '@/features/sales/leads';

/** A `{n}` line of priceVersions with a version number. */
export const versionText = (template: string, version: number): string =>
  template.replace('{n}', String(version));

/** The publish day in the viewer's zone (rule 6: stored UTC, shown local). */
export const publishedLine = (v: Pick<PriceListVersion, 'published_at'>): string =>
  t.priceVersions.publishedAt.replace('{date}', formatDate(v.published_at));

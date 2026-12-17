import type { PriceListVersion } from '@ab/shared';
import { locale, t } from '@ab/mobile-kit';
import { useViewerTz } from '@/core/lib/clock';
import { publishedText, versionTitle } from '@/finance/price-lists/version-text';
import type { VersionListProps } from './VersionList.types';

/** Each version's row words: its number, the day it was published here, its note. */
export function useVersionList({ versions, openId }: VersionListProps) {
  const tz = useViewerTz();
  const rowOf = (v: PriceListVersion, i: number) => ({
    version: v,
    title: versionTitle(v.version),
    subtitle: [publishedText(v.published_at, { tz, locale }), v.note].filter(Boolean).join(' · '),
    current: i === 0,
    open: v.id === openId,
  });
  return { rows: versions.map(rowOf), hint: t.mobilePriceLists.openHint };
}

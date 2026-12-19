import { t } from '../../../lib/i18n/i18n';
import type { ShareAskBannerProps } from './ShareAskBanner.types';

const stopOf = (name: string): string => t.classroom.phoneShare.stopOf.replace('{name}', name);

/** What the banner shows: the requests, the family shares to stop, a failed grant. */
export function askBannerView({ grants }: ShareAskBannerProps) {
  const { asks, sharers, error } = grants;
  return {
    shown: asks.length > 0 || sharers.length > 0 || error !== null,
    asks,
    sharers: sharers.map((p) => ({ ...p, label: stopOf(p.name) })),
    error,
  };
}

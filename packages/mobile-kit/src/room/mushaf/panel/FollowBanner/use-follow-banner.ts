import { useMushafFollow } from '@ab/client-core/mushaf';
import { t } from '../../../../lib/i18n/i18n';
import type { FollowBannerProps } from './FollowBanner.types';

/** Following: a tap keeps this page and stops following; browsing: a tap goes back. */
export function useFollowBanner({ room }: FollowBannerProps) {
  const follow = useMushafFollow(room.mushaf);
  return {
    shown: follow.shown,
    text: follow.browsing ? t.mushaf.follow.browsing : t.mushaf.follow.following,
    variant: follow.browsing ? ('secondary' as const) : ('ghost' as const),
    toggle: follow.toggle,
  };
}

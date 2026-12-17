import { isStudent, useMushafStatus } from '@ab/client-core/mushaf';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { FollowBannerProps } from './FollowBanner.types';

/** Following: a tap keeps this page and stops following; browsing: a tap goes back. */
export function useFollowBanner({ room }: FollowBannerProps) {
  const { mushaf } = room;
  const status = useMushafStatus(mushaf);
  const F = t.mushaf.follow;
  return {
    shown: isStudent(mushaf.me.role),
    browsing: status.browsing,
    text: status.browsing ? F.browsing : F.following,
    toggle: () => (status.browsing ? mushaf.rejoinTeacher() : mushaf.browse(status.page)),
  };
}

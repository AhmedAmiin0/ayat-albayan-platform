import { useMushafFollow } from '@ab/client-core/mushaf';
import { roomWords } from '../../look';
import type { FollowBannerProps } from './FollowBanner.types';

/** Following: a tap keeps this page and stops following; browsing: a tap goes back. */
export function useFollowBanner({ room }: FollowBannerProps) {
  const follow = useMushafFollow(room.mushaf);
  const words = roomWords(room).follow;
  return {
    shown: follow.shown,
    browsing: follow.browsing,
    text: follow.browsing ? words.browsing : words.following,
    toggle: follow.toggle,
  };
}

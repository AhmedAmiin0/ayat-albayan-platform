import { useMushafFollow } from '@ab/client-core/mushaf';
import { roomWords } from '@ab/web-kit/classroom/room/mushaf/room/room-words';
import type { FollowBannerProps } from './FollowBanner.types';

/** Following: a tap keeps this page and stops following; browsing: a tap goes back. */
export function useFollowBanner({ room }: FollowBannerProps) {
  const follow = useMushafFollow(room.mushaf);
  const words = roomWords(room).follow;
  return {
    ...follow,
    text: follow.browsing ? words.browsing : words.following,
  };
}

import { usePublicConfig } from '@ab/web-kit';

/** The watch-together video's admin switch (docs/78): off hides «Video by link» in the room. */
export function useVideoSwitch(): { enabled: boolean } {
  return { enabled: usePublicConfig().classroom_video_enabled };
}

import { usePublicConfig } from '@ab/web-kit';

/** The watch-together video's admin switch (docs/78): off hides «فيديو برابط» in the room. */
export function useVideoSwitch(): { enabled: boolean } {
  return { enabled: usePublicConfig().classroom_video_enabled };
}

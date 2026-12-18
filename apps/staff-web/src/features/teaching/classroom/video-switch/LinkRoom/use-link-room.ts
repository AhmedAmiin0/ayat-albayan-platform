import { useVideoSwitch } from '@/features/teaching/classroom/video-switch/use-video-switch';

export function useLinkRoom() {
  return { video: useVideoSwitch() };
}

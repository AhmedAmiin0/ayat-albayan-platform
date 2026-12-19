import { useVideoShare } from '@ab/client-core/video';
import type { VideoShareButtonProps } from './VideoShareButton.types';

export function useVideoShareButton({ room }: VideoShareButtonProps) {
  return useVideoShare(room);
}

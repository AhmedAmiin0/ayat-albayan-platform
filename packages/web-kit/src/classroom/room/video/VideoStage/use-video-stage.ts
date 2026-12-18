import { useVideoControls } from '@ab/client-core/video';
import type { VideoStageProps } from './VideoStage.types';

export function useVideoStage({ room }: VideoStageProps) {
  return useVideoControls(room.video);
}

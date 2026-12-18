import type { VideoSource } from '@ab/shared/video';

export interface VideoLinkSheetProps {
  open: boolean;
  onPlay: (source: VideoSource) => void;
  onClose: () => void;
}

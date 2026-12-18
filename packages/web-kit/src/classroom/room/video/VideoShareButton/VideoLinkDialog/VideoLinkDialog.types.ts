import type { VideoSource } from '@ab/shared/video';

export interface VideoLinkDialogProps {
  onPlay: (source: VideoSource) => void;
  onClose: () => void;
}

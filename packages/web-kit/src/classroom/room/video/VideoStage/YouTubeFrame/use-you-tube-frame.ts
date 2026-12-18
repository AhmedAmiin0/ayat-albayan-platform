import { useRef } from 'react';
import { useYouTubePlayer } from '@ab/web-kit/classroom/room/video/player/use-youtube-player';
import type { YouTubeFrameProps } from './YouTubeFrame.types';

export function useYouTubeFrame(props: YouTubeFrameProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  useYouTubePlayer({ frame, ...props });
  return { frame };
}

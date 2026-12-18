import { useRef } from 'react';
import { useHtmlVideo } from '@ab/web-kit/classroom/room/video/player/use-html-video';
import type { DirectVideoProps } from './DirectVideo.types';

export function useDirectVideo({ url, events, onPlayer }: Omit<DirectVideoProps, 'onFailed'>) {
  const ref = useRef<HTMLVideoElement>(null);
  useHtmlVideo({ video: ref, url, events, onPlayer });
  return { ref };
}

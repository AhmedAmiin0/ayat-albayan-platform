import { useRoomVideo } from '@ab/client-core/video';
import { useState } from 'react';
import type { VideoShareButtonProps } from './VideoShareButton.types';

export function useVideoShareButton({ room }: VideoShareButtonProps) {
  const view = useRoomVideo(room.video);
  const [asking, setAsking] = useState(false);
  return {
    shown: room.enabled && view.canOpen,
    on: view.source !== null,
    asking,
    ask: () => setAsking(true),
    close: () => setAsking(false),
    open: view.open,
  };
}

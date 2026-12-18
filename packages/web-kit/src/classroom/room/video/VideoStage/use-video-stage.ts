import { usePlayerFollow, useRoomVideo, type VideoPlayerPort } from '@ab/client-core/video';
import { useState } from 'react';
import type { VideoStageProps } from './VideoStage.types';

export function useVideoStage({ room }: VideoStageProps) {
  const { video } = room;
  const view = useRoomVideo(video);
  const [player, setPlayer] = useState<VideoPlayerPort | null>(null);
  const follow = usePlayerFollow(video, player);
  const toggle = () => {
    const pos = video.position();
    if (view.playing) view.pause(pos);
    else view.play(pos);
  };
  return { view, follow, onPlayer: setPlayer, toggle, stop: view.stop };
}

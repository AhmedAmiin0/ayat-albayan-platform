import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';
import { useEffect, useEffectEvent } from 'react';
import {
  expoVideoPlayer,
  listenExpoFailure,
  listenExpoVideo,
  useNativeVideoPlayer,
} from './expo-video.adapter';

interface ExpoPlayerInput {
  url: string;
  events: PlayerEvents;
  onPlayer: (player: VideoPlayerPort | null) => void;
  onFailed: () => void;
}

/** An expo-video player for `url`, handed to the room, with its native controls relayed. */
export function useExpoPlayer({ url, events, onPlayer, onFailed }: ExpoPlayerInput) {
  const player = useNativeVideoPlayer(url);
  const tell = useEffectEvent((playing: boolean, pos: number) =>
    (playing ? events.onPlay : events.onPause)(pos),
  );
  const ready = useEffectEvent(onPlayer);
  const failed = useEffectEvent(onFailed);
  useEffect(() => {
    ready(expoVideoPlayer(player));
    const off = listenExpoVideo(player, {
      onPlay: (pos) => tell(true, pos),
      onPause: (pos) => tell(false, pos),
    });
    const offFailure = listenExpoFailure(player, failed);
    return () => {
      off();
      offFailure();
      ready(null);
    };
  }, [player]);
  return player;
}

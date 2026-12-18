import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';
import { useEffect, useEffectEvent } from 'react';
import { expoVideoPlayer, listenExpoVideo, useNativeVideoPlayer } from './expo-video.adapter';

interface ExpoPlayerInput {
  url: string;
  events: PlayerEvents;
  onPlayer: (player: VideoPlayerPort | null) => void;
}

/** An expo-video player for `url`, handed to the room, with its native controls relayed. */
export function useExpoPlayer({ url, events, onPlayer }: ExpoPlayerInput) {
  const player = useNativeVideoPlayer(url);
  const tell = useEffectEvent((playing: boolean, pos: number) =>
    (playing ? events.onPlay : events.onPause)(pos),
  );
  const ready = useEffectEvent(onPlayer);
  useEffect(() => {
    ready(expoVideoPlayer(player));
    const off = listenExpoVideo(player, {
      onPlay: (pos) => tell(true, pos),
      onPause: (pos) => tell(false, pos),
    });
    return () => {
      off();
      ready(null);
    };
  }, [player]);
  return player;
}

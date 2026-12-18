import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';
import { useEffect, useEffectEvent, type RefObject } from 'react';
import { loadYouTubeApi } from './youtube-api.adapter';
import { attachYouTube } from './youtube-player.adapter';

interface YouTubePlayerInput {
  frame: RefObject<HTMLIFrameElement | null>;
  id: string;
  events: PlayerEvents;
  onPlayer: (player: VideoPlayerPort | null) => void;
  onFailed: () => void;
}

/** Drives the embed in `frame` through the IFrame Player API while it shows video `id`. */
export function useYouTubePlayer(input: YouTubePlayerInput): void {
  const { frame, id, events, onPlayer } = input;
  const failed = useEffectEvent(input.onFailed);
  const tell = useEffectEvent((name: keyof PlayerEvents, pos: number) => events[name](pos));
  const ready = useEffectEvent(onPlayer);
  useEffect(() => {
    let close: () => void = () => undefined;
    let live = true;
    const relay: PlayerEvents = {
      onPlay: (pos) => tell('onPlay', pos),
      onPause: (pos) => tell('onPause', pos),
      onSeek: (pos) => tell('onSeek', pos),
    };
    void loadYouTubeApi().then((api) => {
      const el = frame.current;
      if (live && el) close = attachYouTube({ api, frame: el, events: relay, failed }, ready);
    });
    return () => {
      live = false;
      close();
      ready(null);
    };
  }, [frame, id]);
}

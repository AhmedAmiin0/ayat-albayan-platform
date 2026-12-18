import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';
import { useEffect, useEffectEvent, type RefObject } from 'react';
import { htmlVideoPlayer, listenHtmlVideo } from './html-video.adapter';

interface HtmlVideoInput {
  video: RefObject<HTMLVideoElement | null>;
  url: string;
  events: PlayerEvents;
  onPlayer: (player: VideoPlayerPort | null) => void;
}

/** Hands the <video> in `video` to the room while it plays `url`, and relays its own controls. */
export function useHtmlVideo({ video, url, events, onPlayer }: HtmlVideoInput): void {
  const tell = useEffectEvent((name: keyof PlayerEvents, pos: number) => events[name](pos));
  const ready = useEffectEvent(onPlayer);
  useEffect(() => {
    const el = video.current;
    if (!el) return undefined;
    ready(htmlVideoPlayer(el));
    const off = listenHtmlVideo(el, {
      onPlay: (pos) => tell('onPlay', pos),
      onPause: (pos) => tell('onPause', pos),
      onSeek: (pos) => tell('onSeek', pos),
    });
    return () => {
      off();
      ready(null);
    };
  }, [video, url]);
}

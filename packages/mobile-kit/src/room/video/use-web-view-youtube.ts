import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';
import { useEffect, useEffectEvent, useState } from 'react';
import { webViewYouTube } from './youtube/webview-youtube.adapter';
import type { YouTubeHeard } from './youtube/youtube.types';

interface WebViewYouTubeInput {
  events: PlayerEvents;
  onPlayer: (player: VideoPlayerPort | null) => void;
  onFailed: () => void;
}

interface PageMessage {
  nativeEvent: { data: string };
}

/** The YouTube page in a web view, handed to the room once its API answers; gone on unmount. */
export function useWebViewYouTube({ events, onPlayer, onFailed }: WebViewYouTubeInput) {
  const [yt] = useState(webViewYouTube);
  const gone = useEffectEvent(() => onPlayer(null));
  useEffect(() => () => gone(), []);
  const act: Readonly<Record<YouTubeHeard['kind'], (heard: YouTubeHeard) => void>> = {
    ready: () => onPlayer(yt.port),
    play: (h) => h.kind === 'play' && events.onPlay(h.pos),
    pause: (h) => h.kind === 'pause' && events.onPause(h.pos),
    failed: onFailed,
  };
  return {
    view: yt.attach,
    onMessage: ({ nativeEvent }: PageMessage) => {
      const heard = yt.hear(nativeEvent.data);
      if (heard) act[heard.kind](heard);
    },
  };
}

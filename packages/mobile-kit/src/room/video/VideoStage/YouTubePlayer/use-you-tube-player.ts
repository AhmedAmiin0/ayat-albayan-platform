import { useEffect, useEffectEvent, useRef, useState } from 'react';
import type { NativeWebViewHandle } from '../../webview.adapter';
import { webViewYouTube } from '../../youtube/webview-youtube.adapter';
import { staysInPlayer, YOUTUBE_PAGE_BASE, youtubePage } from '../../youtube/youtube-page';
import type { YouTubeHeard } from '../../youtube/youtube.types';
import type { YouTubePlayerProps } from './YouTubePlayer.types';

interface PageMessage {
  nativeEvent: { data: string };
}

/** The nocookie player in a web view, handed to the room once its API answers. */
export function useYouTubePlayer({ id, events, onPlayer, onFailed }: YouTubePlayerProps) {
  const view = useRef<NativeWebViewHandle | null>(null);
  const [yt] = useState(() => webViewYouTube((js) => view.current?.injectJavaScript(js)));
  const gone = useEffectEvent(() => onPlayer(null));
  useEffect(() => () => gone(), []);
  const act: Readonly<Record<YouTubeHeard['kind'], (heard: YouTubeHeard) => void>> = {
    ready: () => onPlayer(yt.port),
    play: (h) => h.kind === 'play' && events.onPlay(h.pos),
    pause: (h) => h.kind === 'pause' && events.onPause(h.pos),
    failed: onFailed,
  };
  const html = youtubePage(id);
  return {
    view,
    source: html === null ? null : { html, baseUrl: YOUTUBE_PAGE_BASE },
    onMessage: ({ nativeEvent }: PageMessage) => {
      const heard = yt.hear(nativeEvent.data);
      if (heard) act[heard.kind](heard);
    },
    stays: ({ url }: { url: string }) => staysInPlayer(url),
  };
}

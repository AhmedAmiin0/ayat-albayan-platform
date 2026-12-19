import type { YouTubeApi } from './player.types';

const API_SRC = 'https://www.youtube.com/iframe_api';

let loading: Promise<YouTubeApi> | null = null;

function inject(resolve: (api: YouTubeApi) => void): void {
  const before = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    before?.();
    if (window.YT) resolve(window.YT);
  };
  const script = document.createElement('script');
  script.src = API_SRC;
  script.async = true;
  document.head.append(script);
}

/** The YouTube IFrame Player API, loaded once on the first shared YouTube video. */
export function loadYouTubeApi(): Promise<YouTubeApi> {
  if (window.YT) return Promise.resolve(window.YT);
  loading ??= new Promise(inject);
  return loading;
}

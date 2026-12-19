import { useWebViewYouTube } from '../../../use-web-view-youtube';
import { staysInPlayer, YOUTUBE_PAGE_BASE, youtubePage } from '../../../youtube/youtube-page';
import type { YouTubePlayerProps } from './YouTubePlayer.types';

export function useYouTubePlayer({ id, ...player }: YouTubePlayerProps) {
  const page = useWebViewYouTube(player);
  const html = youtubePage(id);
  return {
    ...page,
    source: html === null ? null : { html, baseUrl: YOUTUBE_PAGE_BASE },
    stays: ({ url }: { url: string }) => staysInPlayer(url),
  };
}

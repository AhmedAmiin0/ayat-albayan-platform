import { videoSource, youtubeEmbedUrl } from '@ab/shared/video';

/** The page's own origin: YouTube refuses an embed without a referrer (player error 153). */
export const YOUTUBE_PAGE_BASE = 'https://www.youtube-nocookie.com';

const PLAYER_PAGES = ['https://www.youtube-nocookie.com/', 'https://www.youtube.com/'];

const isPlayerPage = (url: string): boolean =>
  PLAYER_PAGES.some((page) => url.startsWith(page)) && !url.includes('/watch');

/** The initial page, YouTube's player and its API: never a link out of the room. */
export const staysInPlayer = (url: string): boolean => url === 'about:blank' || isPlayerPage(url);

// The IFrame API has no time event, and the room reads the player's second synchronously, so the
// page reports it twice a second. Its src is built from the parsed id, never from pasted text.
const page = (src: string): string => `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>html,body{margin:0;height:100%;background:transparent}
iframe{border:0;width:100%;height:100%}</style>
</head><body>
<iframe id="p" src="${src}" allow="autoplay; encrypted-media" allowfullscreen></iframe>
<script>
var post = function (m) { window.ReactNativeWebView.postMessage(JSON.stringify(m)); };
var at = function (e) { return { e: e, s: player.getPlayerState(), t: player.getCurrentTime() }; };
var player;
function onYouTubeIframeAPIReady() {
  player = new YT.Player('p', { events: {
    onReady: function () {
      post({ e: 'ready' });
      setInterval(function () { post(at('time')); }, 500);
    },
    onStateChange: function () { post(at('state')); },
    onError: function (ev) { post({ e: 'error', c: ev.data }); }
  } });
}
</script>
<script src="https://www.youtube.com/iframe_api"></script>
</body></html>`;

/** The player page for a YouTube id the room's schema accepts; null for anything else. */
export function youtubePage(id: string): string | null {
  const parsed = videoSource.safeParse({ k: 'yt', id });
  return parsed.success && parsed.data.k === 'yt' ? page(youtubeEmbedUrl(parsed.data.id)) : null;
}

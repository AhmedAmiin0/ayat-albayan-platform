import { youtubeBridgeMessage, type YouTubeBridgeMessage } from './youtube-bridge.schemas';
import type { PageHandle, YouTubeBridge, YouTubeHeard } from './youtube.types';

type Hear = (m: YouTubeBridgeMessage) => YouTubeHeard | null;

const PLAYING = 1;
const PAUSED = 2;

const decodeJson: (text: string) => unknown = JSON.parse;

function parse(text: string): YouTubeBridgeMessage | null {
  try {
    const parsed = youtubeBridgeMessage.safeParse(decodeJson(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Only a number reaches the page's script: a tenth of a second, 0 for anything else. */
const secondsOf = (n: number): string => (Number.isFinite(n) && n > 0 ? n.toFixed(1) : '0');

const command = (call: string): string => `window.player && player.${call}; true;`;

const STATE_HEARD: Readonly<Record<number, (pos: number) => YouTubeHeard>> = {
  [PLAYING]: (pos) => ({ kind: 'play', pos }),
  [PAUSED]: (pos) => ({ kind: 'pause', pos }),
};

/**
 * The YouTube player inside the phone's web view (react-native-webview), driven by scripts
 * injected into the page once the web view is attached. Its clock is the page's last report.
 */
export function webViewYouTube(): YouTubeBridge {
  let page: PageHandle | null = null;
  const run = (js: string) => page?.injectJavaScript(js);
  const clock = { t: 0, playing: false };
  const tick = (msg: { s: number; t: number }) => {
    clock.t = msg.t;
    clock.playing = msg.s === PLAYING;
  };
  const ON: Readonly<Record<YouTubeBridgeMessage['e'], Hear>> = {
    ready: () => ({ kind: 'ready' }),
    time: (m) => {
      if (m.e === 'time') tick(m);
      return null;
    },
    state: (m) => {
      if (m.e !== 'state') return null;
      tick(m);
      return STATE_HEARD[m.s]?.(m.t) ?? null;
    },
    error: () => ({ kind: 'failed' }),
  };
  return {
    port: {
      play: () => {
        run(command('playVideo()'));
        return Promise.resolve(true);
      },
      pause: () => run(command('pauseVideo()')),
      seek: (seconds) => run(command(`seekTo(${secondsOf(seconds)}, true)`)),
      position: () => clock.t,
      playing: () => clock.playing,
    },
    attach: (view) => {
      page = view;
    },
    hear: (data) => {
      const msg = parse(data);
      return msg ? ON[msg.e](msg) : null;
    },
  };
}

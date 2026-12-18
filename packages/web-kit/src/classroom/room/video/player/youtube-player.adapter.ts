import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';
import type { YouTubeApi, YouTubePlayer } from './player.types';

const PLAYING = 1;
const PAUSED = 2;

function portOf(player: YouTubePlayer): VideoPlayerPort {
  return {
    // The player shows its own play button when the browser blocks sound, so this never waits.
    play: () => {
      player.playVideo();
      return Promise.resolve(true);
    },
    pause: () => player.pauseVideo(),
    seek: (seconds) => player.seekTo(seconds, true),
    position: () => player.getCurrentTime(),
    playing: () => player.getPlayerState() === PLAYING,
  };
}

const STATE_EVENT: Readonly<Record<number, keyof PlayerEvents>> = {
  [PLAYING]: 'onPlay',
  [PAUSED]: 'onPause',
};

interface Attach {
  api: YouTubeApi;
  frame: HTMLIFrameElement;
  events: PlayerEvents;
  /** The video cannot play (removed, private, or its owner blocked embedding). */
  failed: () => void;
}

/**
 * Drives an iframe that already shows the nocookie embed (its src is built from the video id,
 * never from the pasted text). `ready` gets the port once the player answers; returns the close.
 */
export function attachYouTube(at: Attach, ready: (port: VideoPlayerPort) => void): () => void {
  const player = new at.api.Player(at.frame, {
    events: {
      onReady: () => ready(portOf(player)),
      onError: at.failed,
      onStateChange: ({ data }) => {
        const name = STATE_EVENT[data];
        if (name) at.events[name](player.getCurrentTime());
      },
    },
  });
  return () => player.destroy();
}

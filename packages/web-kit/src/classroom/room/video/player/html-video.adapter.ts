import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';

/** A direct https video in a <video> element. */
export function htmlVideoPlayer(el: HTMLVideoElement): VideoPlayerPort {
  return {
    play: () =>
      el.play().then(
        () => true,
        () => false,
      ),
    pause: () => el.pause(),
    seek: (seconds) => void (el.currentTime = seconds),
    position: () => el.currentTime,
    playing: () => !el.paused,
  };
}

/** The element's own play, pause and seek, as the room hears them; returns the unlisten. */
export function listenHtmlVideo(el: HTMLVideoElement, events: PlayerEvents): () => void {
  const play = () => events.onPlay(el.currentTime);
  const pause = () => events.onPause(el.currentTime);
  const seek = () => events.onSeek(el.currentTime);
  el.addEventListener('play', play);
  el.addEventListener('pause', pause);
  el.addEventListener('seeked', seek);
  return () => {
    el.removeEventListener('play', play);
    el.removeEventListener('pause', pause);
    el.removeEventListener('seeked', seek);
  };
}

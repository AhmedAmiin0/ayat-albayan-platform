import type { PlayerEvents, VideoPlayerPort } from '@ab/client-core/video';
import { useVideoPlayer, VideoView, type VideoPlayer } from 'expo-video';

/** expo-video's view and player hook, reached only through this adapter. */
export const NativeVideoView = VideoView;
export const useNativeVideoPlayer = (url: string): VideoPlayer => useVideoPlayer(url);

/** The members of expo-video's player the room drives. */
interface ExpoPlayer {
  play(): void;
  pause(): void;
  currentTime: number;
  readonly playing: boolean;
  addListener(
    name: 'playingChange',
    listener: (event: { isPlaying: boolean }) => void,
  ): { remove(): void };
}

/** A direct https video in an expo-video player (already in both store builds). */
export function expoVideoPlayer(player: ExpoPlayer): VideoPlayerPort {
  return {
    play: () => {
      player.play();
      return Promise.resolve(true);
    },
    pause: () => player.pause(),
    seek: (seconds) => void (player.currentTime = seconds),
    position: () => player.currentTime,
    playing: () => player.playing,
  };
}

/** The member of expo-video's player that tells a failed source. */
interface ExpoStatus {
  addListener(
    name: 'statusChange',
    listener: (event: { status: string }) => void,
  ): { remove(): void };
}

/** The player could not load its source (a dead link, a format the phone cannot play). */
export function listenExpoFailure(player: ExpoStatus, failed: () => void): () => void {
  const sub = player.addListener('statusChange', ({ status }) => {
    if (status === 'error') failed();
  });
  return () => sub.remove();
}

/** The native controls' play and pause, as the room hears them; returns the unlisten. */
export function listenExpoVideo(
  player: ExpoPlayer,
  events: Pick<PlayerEvents, 'onPlay' | 'onPause'>,
): () => void {
  const sub = player.addListener('playingChange', ({ isPlaying }) =>
    (isPlaying ? events.onPlay : events.onPause)(player.currentTime),
  );
  return () => sub.remove();
}

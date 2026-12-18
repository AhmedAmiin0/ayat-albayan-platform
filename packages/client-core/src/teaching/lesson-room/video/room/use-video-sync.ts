import { useEffect } from 'react';
import type { VideoStore } from '../store/video-store.types';
import { connectVideo } from './connect-video';
import type { VideoRoomPort } from './video-room.port';

/** Keeps the video store on the room while both exist; `null` while the room is not connected. */
export function useVideoSync(video: VideoStore, port: VideoRoomPort | null): void {
  useEffect(() => (port ? connectVideo(video, port) : undefined), [video, port]);
}

import { useEffect, useState } from 'react';
import { useRoomVideo } from '../store/use-room-video';
import type { VideoStore } from '../store/video-store.types';
import { followRoom } from './follow-room';
import type { PlayerFollow, VideoPlayerPort } from './video-player.port';

interface Follow {
  video: VideoStore;
  player: VideoPlayerPort | null;
}

const followNow = ({ video, player }: Follow): Promise<boolean> =>
  player ? followRoom(player, video.state.getState(), video.now()) : Promise.resolve(true);

/** Keeps the local player on the room's second, and its position readable by the ticks. */
export function usePlayerFollow(video: VideoStore, player: VideoPlayerPort | null): PlayerFollow {
  const view = useRoomVideo(video);
  const [blocked, setBlocked] = useState(false);
  const follow = () => void followNow({ video, player }).then((ok) => setBlocked(!ok));
  useEffect(() => {
    if (!player) return undefined;
    video.setProbe(player.position);
    return () => video.setProbe(null);
  }, [video, player]);
  useEffect(() => {
    let live = true;
    void followNow({ video, player }).then((ok) => {
      if (live) setBlocked(!ok);
    });
    return () => void (live = false);
  }, [video, player, view.source, view.playing, view.pos, view.at]);
  const control = { onPlay: video.play, onPause: video.pause, onSeek: video.seek };
  const snapBack = { onPlay: follow, onPause: follow, onSeek: follow };
  return { blocked, tap: follow, events: view.canControl ? control : snapBack };
}

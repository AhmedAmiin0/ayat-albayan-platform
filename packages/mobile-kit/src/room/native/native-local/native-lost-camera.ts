import type { Room } from 'livekit-client';
import type { LiveKitNative } from '../livekit-native';
import { ownCamera } from './native-camera';

/**
 * With a full reconnect LiveKit takes the camera out of the room, opens it and sends it anew. One
 * that fails on the way is gone without a word, and may still be running.
 */
export function lostCamera(lk: LiveKitNative['lk'], room: Room): () => boolean {
  let before: ReturnType<typeof ownCamera>;
  let lost = false;
  const own = () => ownCamera(lk, room);
  room
    .on(lk.RoomEvent.Reconnecting, () => {
      before = own();
      lost = false;
    })
    .on(lk.RoomEvent.Reconnected, () => {
      lost = before?.isMuted === false && !own();
      if (lost) before?.stop();
    })
    .on(lk.RoomEvent.Disconnected, () => {
      lost = false;
    });
  return () => lost && !own();
}

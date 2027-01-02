import type { RoomClient } from '../../model/room-types';
import type { LiveKitNative } from '../livekit-native';
import { localControls } from '../native-local';
import { roomStore } from '../native-store';
import { nativeData } from './native-data';
import { steadyEngine } from './steady-engine';

/**
 * The real client: one livekit-client Room behind RoomClient (the web's livekit-room.ts, for the
 * phone).
 */
export function createNativeClient({ lk }: LiveKitNative): RoomClient {
  const room = new lk.Room({ adaptiveStream: true, dynacast: true });
  const store = roomStore(lk, room);
  // Left before the join finished (back, sign-out while the token or audio was awaited): a
  // connect never starts, or is undone, so no room keeps the mic and camera behind a closed screen.
  let closed = false;
  let left = false;
  const ensureOpen = () => {
    if (closed) throw new Error('room client closed');
  };
  // A disconnect while joining (the network, DeleteRoom) fails the join: never live on a dead room.
  const ensureAlive = () => {
    if (store.closed()) throw new Error('room dropped while joining');
  };
  /** A question or a press answered late never opens a device behind a room that is over. */
  const over = () => closed || left || store.closed();
  const local = localControls({ lk }, room, { emit: store.emit, over, steady: store.steady });
  return {
    async connect(join, media) {
      ensureOpen();
      left = false;
      store.reset();
      await room.connect(join.url, join.token);
      if (closed) void room.disconnect();
      ensureOpen();
      steadyEngine(room.engine);
      const turns = await local.start(media);
      ensureAlive();
      store.setStatus('connected');
      return turns;
    },
    disconnect: () => {
      left = true;
      void room.disconnect();
    },
    close: () => {
      closed = true;
      void room.disconnect();
    },
    snapshot: store.snapshot,
    subscribe: store.subscribe,
    setMic: async (on) => (over() ? 'failed' : local.setMic(on)),
    setCamera: async (on) => (over() ? 'failed' : local.setCamera(on)),
    setScreenShare: local.setScreenShare,
    asking: local.asking,
    switchCamera: local.switchCamera,
    reviveCamera: local.reviveCamera,
    ...nativeData({ lk }, room),
  };
}

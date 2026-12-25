import { vi } from 'vitest';

/** livekit-client's place in a test: a room that connects, with nobody in it. */
export function livekitClient(connect: () => Promise<void>) {
  class Room {
    localParticipant = {
      identity: 'me',
      isLocal: true,
      trackPublications: new Map(),
      setMicrophoneEnabled: () => Promise.resolve(),
      setCameraEnabled: () => Promise.resolve(),
      publishData: () => Promise.resolve(),
    };
    remoteParticipants = new Map();
    canPlaybackAudio = true;
    connect = connect;
    startAudio = () => Promise.resolve();
    disconnect = vi.fn();
    on() {
      return this;
    }
    off() {
      return this;
    }
  }
  const RoomEvent = new Proxy({}, { get: (_t, k) => String(k) });
  return { Room, RoomEvent, DisconnectReason: {}, Track: { Source: {} } };
}

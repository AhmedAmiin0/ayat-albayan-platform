import { vi } from 'vitest';

const MIC_ON = { isMicrophoneEnabled: true };
const CAM_ON = { isCameraEnabled: true };

/** The person's own side of a room: its microphone and camera are on once they were turned on. */
function localPerson() {
  const me = {
    identity: 'me',
    isLocal: true,
    isMicrophoneEnabled: false,
    isCameraEnabled: false,
    trackPublications: new Map(),
    setMicrophoneEnabled: async (on: boolean) => void (me.isMicrophoneEnabled = on),
    setCameraEnabled: async (on: boolean) => void (me.isCameraEnabled = on),
    getTrackPublication: () => undefined,
    createTracks: async (wish: object) => [
      {
        goLive: () => Object.assign(me, 'audio' in wish ? MIC_ON : CAM_ON),
        stop: () => undefined,
      },
    ],
    publishTrack: async (track: { goLive: () => void }) => track.goLive(),
    publishData: () => Promise.resolve(),
  };
  return me;
}

/** livekit-client's place in a test: a room that connects, with nobody else in it. */
export function livekitClient(connect: () => Promise<void>) {
  /** Every room the page opened, one for each try. */
  const rooms: Room[] = [];
  class Room {
    localParticipant = localPerson();
    remoteParticipants = new Map();
    canPlaybackAudio = true;
    connect = connect;
    startAudio = () => Promise.resolve();
    disconnect = vi.fn();
    constructor() {
      rooms.push(this);
    }
    on() {
      return this;
    }
    off() {
      return this;
    }
  }
  const RoomEvent = new Proxy({}, { get: (_t, k) => String(k) });
  return { rooms, Room, RoomEvent, DisconnectReason: {}, Track: { Source: {} } };
}

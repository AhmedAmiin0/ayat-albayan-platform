// Test-only: the few livekit-client members native-client.ts / native-local.ts use, as a fake (no
// WebRTC in Node). `emit` fires a Room event the way LiveKit does.
import type { LiveKitNative } from './livekit-native';

type Handler = (...args: unknown[]) => void;

interface Permission {
  canPublish: boolean;
  canPublishSources: number[];
}

export function fakeParticipant(identity: string, metadata?: string) {
  const pubs = new Map<string, unknown>();
  const me = {
    identity,
    metadata,
    permissions: undefined as Permission | undefined,
    name: identity,
    isSpeaking: false,
    isMicrophoneEnabled: false,
    isCameraEnabled: false,
    pubs,
    getTrackPublication: (source: string) => pubs.get(source),
    setMicrophoneEnabled: jest.fn((on: boolean) => {
      me.isMicrophoneEnabled = on;
      return Promise.resolve();
    }),
    setCameraEnabled: jest.fn((on: boolean) => {
      me.isCameraEnabled = on;
      return Promise.resolve();
    }),
    setScreenShareEnabled: jest.fn((_on: boolean) => Promise.resolve()),
    createScreenTracks: jest.fn(() => Promise.resolve([])),
    publishData: jest.fn((_bytes: Uint8Array, _options: unknown) => Promise.resolve()),
  };
  return me;
}

export function fakeLivekit() {
  const handlers = new Map<string, Handler[]>();
  const local = fakeParticipant('me');
  const engine = {
    negotiate: jest.fn(() => Promise.resolve()),
    client: { onLeave: jest.fn(), sendLeave: jest.fn(() => Promise.resolve()) },
  };
  const room = {
    engine,
    localParticipant: local,
    remoteParticipants: new Map<string, ReturnType<typeof fakeParticipant>>(),
    isRecording: false,
    on(ev: string, h: Handler) {
      handlers.set(ev, [...(handlers.get(ev) ?? []), h]);
      return room;
    },
    off(ev: string, h: Handler) {
      handlers.set(
        ev,
        (handlers.get(ev) ?? []).filter((x) => x !== h),
      );
      return room;
    },
    connect: jest.fn(() => Promise.resolve()),
    disconnect: jest.fn(() => Promise.resolve()),
  };
  const emit = (ev: string, ...args: unknown[]) => handlers.get(ev)?.forEach((h) => h(...args));
  const RoomEvent = new Proxy({}, { get: (_t, key) => String(key) });
  const lk = {
    Room: jest.fn(() => room),
    RoomEvent,
    Track: { Source: { Camera: 'camera', ScreenShare: 'screen_share' } },
    DisconnectReason: {
      DUPLICATE_IDENTITY: 2,
      PARTICIPANT_REMOVED: 4,
      ROOM_DELETED: 5,
      ROOM_CLOSED: 10,
    },
  };
  return { lk: lk as unknown as LiveKitNative['lk'], room, local, emit };
}

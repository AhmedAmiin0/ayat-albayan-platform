import { vi } from 'vitest';
import { EMPTY_SNAPSHOT, type DataPacketIn, type MediaFailure, type ModeratedEvent, type RoomClient, type RoomSnapshot, type TileView } from '@ab/web-kit/classroom/room/components/room-types';

// Test data only: a RoomClient whose state the test drives (livekit-client does not run in jsdom).

export const tile = (o: Partial<TileView> & { key: string }): TileView => ({
  name: o.key,
  identity: o.key,
  role: null,
  isBoard: false,
  shareAllowed: false,
  isLocal: false,
  kind: 'camera',
  speaking: false,
  micOn: true,
  hasVideo: false,
  videoRev: '',
  ...o,
});

export interface FakeClient extends RoomClient {
  push: (patch: Partial<RoomSnapshot>) => void;
  /** Delivers a data packet as if another participant sent it. */
  receive: (packet: DataPacketIn) => void;
  /** As if a staff member muted my microphone or camera. */
  moderate: (e: ModeratedEvent) => void;
  sendData: ReturnType<typeof vi.fn<RoomClient['sendData']>>;
  setBoardTrack: ReturnType<typeof vi.fn<RoomClient['setBoardTrack']>>;
  connect: ReturnType<typeof vi.fn<RoomClient['connect']>>;
  disconnect: ReturnType<typeof vi.fn<RoomClient['disconnect']>>;
  setMic: ReturnType<typeof vi.fn<RoomClient['setMic']>>;
  setCamera: ReturnType<typeof vi.fn<RoomClient['setCamera']>>;
  setShare: ReturnType<typeof vi.fn<RoomClient['setShare']>>;
  startAudio: ReturnType<typeof vi.fn<RoomClient['startAudio']>>;
}

export function fakeClient(
  initial: Partial<RoomSnapshot> = {},
  failures: MediaFailure[] = [],
): FakeClient {
  // Staff by default: may share the screen (a guest's test passes shareAllowed: false).
  let snap: RoomSnapshot = { ...EMPTY_SNAPSHOT, status: 'connected', shareAllowed: true, ...initial };
  const listeners = new Set<(s: RoomSnapshot) => void>();
  const data = new Set<(p: DataPacketIn) => void>();
  const moderated = new Set<(e: ModeratedEvent) => void>();
  const update = (patch: Partial<RoomSnapshot>) => {
    snap = { ...snap, ...patch };
    listeners.forEach((l) => l(snap));
  };
  const pushed = (patch: Partial<RoomSnapshot>) => {
    update(patch);
    return Promise.resolve();
  };
  const client: FakeClient = {
    push: update,
    connect: vi.fn<RoomClient['connect']>(() => Promise.resolve(failures)),
    disconnect: vi.fn<RoomClient['disconnect']>(() => client.push({ status: 'ended' })),
    snapshot: () => snap,
    subscribe(l) {
      listeners.add(l);
      l(snap);
      return () => void listeners.delete(l);
    },
    setMic: vi.fn<RoomClient['setMic']>((on) => pushed({ micOn: on })),
    setCamera: vi.fn<RoomClient['setCamera']>((on) => pushed({ camOn: on })),
    setShare: vi.fn<RoomClient['setShare']>((on) => pushed({ shareOn: on })),
    startAudio: vi.fn<RoomClient['startAudio']>(() => pushed({ canPlayAudio: true })),
    attachVideo: () => () => undefined,
    receive: (packet) => data.forEach((l) => l(packet)),
    moderate: (e) => moderated.forEach((l) => l(e)),
    onModerated(l) {
      moderated.add(l);
      return () => void moderated.delete(l);
    },
    sendData: vi.fn<RoomClient['sendData']>(() => Promise.resolve()),
    onData(l) {
      data.add(l);
      return () => void data.delete(l);
    },
    setBoardTrack: vi.fn<RoomClient['setBoardTrack']>((track) =>
      pushed({ boardShareOn: track !== null }),
    ),
  };
  return client;
}

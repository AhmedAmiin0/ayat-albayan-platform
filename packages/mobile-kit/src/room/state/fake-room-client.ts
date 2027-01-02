// Test-only fake LiveKit client for the room screen (docs/35): the test drives its snapshot.
import { EMPTY_SNAPSHOT, type RoomClient, type RoomSnapshot } from '../model/room-types';
import type { DataPacketIn, PeerEvent, RoomSender } from '../model/room-data.types';

export interface FakeClient extends RoomClient {
  /** Replace the snapshot and tell the screen, as LiveKit's events do. */
  push: (next: Partial<RoomSnapshot>) => void;
  connect: jest.Mock;
  disconnect: jest.Mock;
  close: jest.Mock;
  setMic: jest.Mock;
  setCamera: jest.Mock;
  switchCamera: jest.Mock;
  reviveCamera: jest.Mock;
  asking: jest.Mock;
  sendData: jest.Mock;
  /** A data packet arrives from another participant. */
  deliver: (packet: DataPacketIn) => void;
  /** Someone connects or disconnects; `here` replaces who is in the room. */
  peer: (event: PeerEvent) => void;
  here: (who: RoomSender[]) => void;
}

function fakeData() {
  const data = new Set<(packet: DataPacketIn) => void>();
  const peers = new Set<(event: PeerEvent) => void>();
  let others: RoomSender[] = [];
  const add = <T>(set: Set<T>, l: T) => {
    set.add(l);
    return () => void set.delete(l);
  };
  return {
    sendData: jest.fn(),
    onData: (l: (packet: DataPacketIn) => void) => add(data, l),
    participants: () => others,
    onPeers: (l: (event: PeerEvent) => void) => add(peers, l),
    deliver: (packet: DataPacketIn) => data.forEach((l) => l(packet)),
    peer: (event: PeerEvent) => peers.forEach((l) => l(event)),
    here: (who: RoomSender[]) => void (others = who),
  };
}

export function fakeClient(): FakeClient {
  let snap = EMPTY_SNAPSHOT;
  const listeners = new Set<() => void>();
  return {
    push(next) {
      snap = { ...snap, ...next };
      listeners.forEach((l) => l());
    },
    connect: jest.fn(() => Promise.resolve({ mic: 'done', cam: 'done' })),
    disconnect: jest.fn(),
    close: jest.fn(),
    snapshot: () => snap,
    subscribe(l) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    setMic: jest.fn(() => Promise.resolve('done')),
    setCamera: jest.fn(() => Promise.resolve('done')),
    switchCamera: jest.fn(() => Promise.resolve('done')),
    reviveCamera: jest.fn(() => Promise.resolve('done')),
    asking: jest.fn(() => false),
    setScreenShare: jest.fn(() => Promise.resolve(true)),
    ...fakeData(),
  };
}

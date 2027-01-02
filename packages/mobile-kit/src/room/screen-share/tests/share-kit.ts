import type { DataPacketIn } from '../../model/room-data.types';
import type { RoomTile } from '../../model/room-types';
import type { ScreenShareInput } from '../screen-share.types';

// Test-only: a room client and a snapshot for the phone screen share hooks.

export const tile = (over: Partial<RoomTile> & Pick<RoomTile, 'identity'>): RoomTile => ({
  key: `${over.identity}:${over.screen ? 'screen' : 'camera'}`,
  role: 'guest',
  name: over.identity,
  local: false,
  screen: false,
  micOn: false,
  camOn: false,
  speaking: false,
  video: null,
  ratio: null,
  ...over,
});

export function shareInput(over: Partial<ScreenShareInput> = {}) {
  const heard = new Set<(packet: DataPacketIn) => void>();
  const client = {
    setScreenShare: jest.fn((_on: boolean) => Promise.resolve(true)),
    sendData: jest.fn(),
    onData: (l: (packet: DataPacketIn) => void) => {
      heard.add(l);
      return () => void heard.delete(l);
    },
  };
  const input: ScreenShareInput = {
    client,
    snap: {
      status: 'connected',
      tiles: [tile({ identity: 'me', local: true, role: 'teacher' })],
      shareOn: false,
      shareAllowed: true,
    },
    join: { role: 'teacher', meet: false },
    options: { enabled: true },
    grant: jest.fn(() => Promise.resolve()),
    ...over,
  };
  const deliver = (packet: DataPacketIn) => heard.forEach((l) => l(packet));
  return { input, client, deliver };
}

export const asked = (identity: string): DataPacketIn => ({
  bytes: new TextEncoder().encode('{"t":"request","what":"screen"}'),
  topic: 'share-request',
  from: { identity, role: 'guest' },
});

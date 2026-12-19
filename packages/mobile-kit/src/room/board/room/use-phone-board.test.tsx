import { decodeBoard } from '@ab/client-core/board';
import { act, renderHook } from '@testing-library/react-native';
import type { DataPacketIn, DataSendOptions, RoomData } from '../../model/room-data.types';
import { tile } from '../../state/room-test-kit';
import { usePhoneBoard } from './use-phone-board';
import type { PhoneBoardInput } from './phone-board.types';

function fakeRoom() {
  const listeners = new Set<(p: DataPacketIn) => void>();
  const sent: { msg: string | undefined; options: DataSendOptions }[] = [];
  const room: RoomData = {
    sendData: (bytes, options) => void sent.push({ msg: decodeBoard(bytes)?.t, options }),
    onData: (l) => (listeners.add(l), () => void listeners.delete(l)),
    participants: () => [],
    onPeers: () => () => undefined,
  };
  const hear = (p: DataPacketIn) => listeners.forEach((l) => l(p));
  return { room, sent, hear };
}

const input = (room: RoomData, enabled: boolean): PhoneBoardInput => ({
  room,
  snap: { status: 'connected', tiles: [tile({ local: true, identity: 'teacher-1' })] },
  role: 'teacher',
  options: { enabled },
});

test('switch on: asks for the board on the `board` topic and follows the staff', async () => {
  const { room, sent, hear } = fakeRoom();
  const { result } = await renderHook(() => usePhoneBoard(input(room, true)));
  expect(sent).toEqual([{ msg: 'sync-request', options: { topic: 'board' } }]);
  expect(result.current).toMatchObject({ shown: false, canOpen: true });
  const bytes = new TextEncoder().encode(JSON.stringify({ t: 'open', open: true }));
  await act(() => hear({ bytes, topic: 'board', from: { identity: 'admin-1', role: 'admin' } }));
  expect(result.current.shown).toBe(true);
});

test('switch off: the phone stays off the board topic and offers no button', async () => {
  const { room, sent } = fakeRoom();
  const { result } = await renderHook(() => usePhoneBoard(input(room, false)));
  expect(sent).toEqual([]);
  expect(result.current).toMatchObject({ shown: false, canOpen: false });
});

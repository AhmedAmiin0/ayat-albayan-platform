import { useRoomBoard } from '@ab/client-core/board';
import { useState } from 'react';
import type { RoomTile } from '../../model/room-types';
import { nativeBoardTransport } from '../native/board-transport.native.adapter';
import type { PhoneBoard, PhoneBoardInput } from './phone-board.types';

const isMe = (tile: RoomTile): boolean => tile.local;

/** Listens only with the switch on: off, the phone keeps today's board video. */
const connectedWhile = ({ snap, options }: PhoneBoardInput): boolean =>
  options.enabled && snap.status === 'connected';

/** The board of this room on this phone, on the same `board` topic as the web room. */
export function usePhoneBoard(input: PhoneBoardInput): PhoneBoard {
  const [transport] = useState(() => nativeBoardTransport(input.room));
  const identity = input.snap.tiles.find(isMe)?.identity ?? '';
  const board = useRoomBoard({
    me: { identity, role: input.role },
    transport,
    connected: connectedWhile(input),
  });
  const enabled = input.options.enabled;
  return {
    board,
    shown: enabled && board.board.open,
    canOpen: enabled && board.canManage,
  };
}

import { useEffect, useState } from 'react';
import { useStore } from 'zustand';
import { canAllowStudents, canDraw, canManageBoard, type Drawer } from '../model';
import { createBoardStore, type BoardStore } from '../store';
import { connectBoard } from './connect-board';
import type { BoardTransport } from './board-room.port';
import type { RoomBoard, RoomBoardInput } from './room-board.types';

/** The data channel only once this viewer is in the room under a known identity. */
const liveOf = ({ transport, connected }: RoomBoardInput, me: Drawer): BoardTransport | null =>
  connected && me.identity !== '' ? transport : null;

const sameDrawer = (a: Drawer, b: Drawer): boolean =>
  a.identity === b.identity && a.role === b.role;

function useConnected(board: BoardStore, transport: BoardTransport | null): void {
  useEffect(() => (transport ? connectBoard(board, transport) : undefined), [board, transport]);
}

/**
 * The room's whiteboard for this viewer: one store per identity (a rejoin is a new identity,
 * so a new board), on the data channel while connected.
 */
export function useRoomBoard(input: RoomBoardInput): RoomBoard {
  const [board, setBoard] = useState(() => createBoardStore(input.me));
  if (!sameDrawer(board.me, input.me)) setBoard(createBoardStore(input.me));
  useConnected(board, liveOf(input, input.me));
  const view = useStore(board.view);
  return {
    ...view,
    store: board,
    canDraw: canDraw(board.me, view.board),
    canManage: canManageBoard(board.me.role),
    canAllow: canAllowStudents(board.me.role),
  };
}

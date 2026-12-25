import {
  boardReducer,
  decodeBoard,
  EMPTY_BOARD,
  type BoardInput,
  type BoardState,
} from '@ab/client-core/board';
import { BOARD_TOPIC } from '@ab/shared/board';
import { act, renderHook } from '@testing-library/react';
import type {
  DataPacketIn,
  DataSendOptions,
  RoomPresence,
  RoomSender,
  RoomStatus,
} from '@ab/web-kit/classroom/room/components/room-types';
import { useBoardSync, type BoardSyncOptions } from './use-board-sync';

/** A room's event as the real ones give it: to everyone who listens. */
export const listeners = <T>() => {
  const all = new Set<(event: T) => void>();
  const on = (listener: (event: T) => void) => {
    all.add(listener);
    return () => void all.delete(listener);
  };
  return { on, emit: (event: T) => all.forEach((listener) => listener(event)) };
};

/** Pages of one room: a page whose connection dropped hears nothing, and nothing comes later. */
export function boardChannel(scarce: boolean) {
  const pages = new Map<string, { who: RoomSender; hear: (packet: DataPacketIn) => void }>();
  const offline = new Set<string>();
  const sent: string[] = [];
  const deliver = (from: RoomSender, bytes: Uint8Array, to?: string[]) =>
    [...pages.values()]
      .filter(({ who }) => who !== from && !offline.has(who.identity))
      .filter(({ who }) => !to || to.includes(who.identity))
      .forEach(({ hear }) => hear({ bytes, topic: BOARD_TOPIC, from }));

  return {
    sent,
    page: (who: BoardSyncOptions['me'], start: BoardState = EMPTY_BOARD) => {
      const data = listeners<DataPacketIn>();
      const presence = listeners<RoomPresence>();
      const state = { current: start };
      const room = {
        sendData: async (bytes: Uint8Array, { to }: DataSendOptions) => {
          const kind = decodeBoard(bytes)?.t ?? 'unreadable';
          sent.push(`${who.identity} > ${to?.join() ?? 'all'}: ${kind}`);
          deliver(who, bytes, to);
        },
        onData: data.on,
        participants: () => [...pages.values()].map((x) => x.who).filter((x) => x !== who),
        onPresence: presence.on,
      };
      const dispatch = (input: BoardInput) =>
        void (state.current = boardReducer(state.current, input));
      pages.set(who.identity, { who, hear: data.emit });
      const { rerender } = renderHook(
        (status: RoomStatus) => useBoardSync({ room, status, me: who, state, dispatch, scarce }),
        { initialProps: 'connecting' },
      );
      const goes = (status: RoomStatus) => {
        if (status === 'connected') offline.delete(who.identity);
        else offline.add(who.identity);
        act(() => rerender(status));
      };
      return {
        goes,
        sees: (event: RoomPresence) => act(() => presence.emit(event)),
        shows: () => [state.current.open, state.current.strokes.map((s) => s.id)],
      };
    },
  };
}

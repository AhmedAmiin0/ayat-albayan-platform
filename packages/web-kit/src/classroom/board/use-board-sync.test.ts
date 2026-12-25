// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import {
  boardReducer,
  decodeBoard,
  EMPTY_BOARD,
  encodeBoard,
  type BoardInput,
  type BoardState,
} from '@ab/client-core/board';
import { BOARD_TOPIC, type BoardMessage } from '@ab/shared/board';
import { aStroke } from '@ab/shared/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  DataPacketIn,
  DataSendOptions,
  RoomPresence,
  RoomSender,
  RoomStatus,
} from '@ab/web-kit/classroom/room/components/room-types';
import { useBoardSync } from './use-board-sync';

afterEach(() => vi.useRealTimers());

function fakeRoom(others: RoomSender[] = []) {
  let presence: (e: RoomPresence) => void = () => undefined;
  let data: (packet: DataPacketIn) => void = () => undefined;
  const sendData = vi.fn(async (_bytes: Uint8Array, _opts: DataSendOptions) => undefined);
  const room = {
    sendData,
    onData: (l: (packet: DataPacketIn) => void) => {
      data = l;
      return () => undefined;
    },
    participants: () => others,
    onPresence: (l: (e: RoomPresence) => void) => {
      presence = l;
      return () => undefined;
    },
  };
  const join = (identity: string, role: RoomSender['role'] = 'guardian') =>
    presence({ t: 'joined', who: { identity, role } });
  const hear = (msg: BoardMessage, from: RoomSender) =>
    data({ bytes: encodeBoard(msg), topic: BOARD_TOPIC, from });
  const sentTo = (identity: string) =>
    sendData.mock.calls.filter(([, o]) => o.to?.includes(identity));
  return { room, sendData, join, hear, sentTo };
}

const open: BoardState = { ...EMPTY_BOARD, open: true };

describe('useBoardSync: a newcomer on the web teacher’s board', () => {
  it('the teacher holding the board sends a guardian who joins late the board, to them only', () => {
    const { room, sendData, join } = fakeRoom();
    const me = { identity: 't', role: 'teacher' as const };
    const state = { current: open };
    renderHook(() => useBoardSync({ room, status: 'connected', me, state, dispatch: vi.fn() }));
    join('g');
    const toGuardian = sendData.mock.calls.filter(([, o]) => o.to?.includes('g'));
    expect(toGuardian.map(([bytes]) => decodeBoard(bytes)?.t)).toContain('sync');
  });

  it('a guest seat never sends a newcomer the board', () => {
    const { room, sendData, join } = fakeRoom();
    const me = { identity: 's', role: 'guest' as const };
    const state = { current: open };
    renderHook(() => useBoardSync({ room, status: 'connected', me, state, dispatch: vi.fn() }));
    join('g');
    expect(sendData.mock.calls.filter(([, o]) => o.to?.includes('g'))).toEqual([]);
  });
});

describe('useBoardSync: who sends the board on a channel with little room', () => {
  const me = { identity: 't', role: 'teacher' as const };
  const state = { current: open };

  it('greets only who cannot ask for it', () => {
    const { room, join, sentTo } = fakeRoom();
    const dispatch = vi.fn();
    renderHook(() =>
      useBoardSync({ room, status: 'connected', me, state, dispatch, scarce: true }),
    );
    join('s', 'guest');
    join('g', 'guardian');
    expect(sentTo('s')).toEqual([]);
    expect(sentTo('g')).toHaveLength(1);
  });

  it('leaves a request to the one staff seat that answers it', () => {
    const asker = { identity: 's', role: 'guest' as const };
    const drawn = { ...open, strokes: [aStroke().by('g1').build()] };
    const answers = (who: BoardInput['from'], role: 'teacher' | 'guest') => {
      const { room, hear, sentTo } = fakeRoom([asker, who]);
      const mine = { identity: 'g1', role };
      renderHook(() =>
        useBoardSync({
          room,
          status: 'connected',
          me: mine,
          state: { current: drawn },
          dispatch: vi.fn(),
        }),
      );
      hear({ t: 'sync-request' }, asker);
      return sentTo('s').length;
    };
    expect(answers({ identity: 'g2', role: 'guest' }, 'teacher')).toBe(1);
    expect(answers({ identity: 't', role: 'teacher' }, 'guest')).toBe(0);
  });
});

describe('useBoardSync after a drop', () => {
  it('asks again, and shows the board as the staff has it: what was cleared is gone', () => {
    const teacher = { identity: 't', role: 'teacher' as const };
    const me = { identity: 's', role: 'guest' as const };
    const { room, sendData, hear } = fakeRoom([teacher]);
    const old = { ...open, strokes: [aStroke().by('t').build()] };
    const state: { current: BoardState } = { current: old };
    const dispatch = (input: BoardInput) =>
      void (state.current = boardReducer(state.current, input));
    const asks = () =>
      sendData.mock.calls.filter(([bytes]) => decodeBoard(bytes)?.t === 'sync-request').length;
    const { rerender } = renderHook(
      (status: RoomStatus) => useBoardSync({ room, status, me, state, dispatch }),
      { initialProps: 'connected' },
    );
    expect(asks()).toBe(1);
    rerender('reconnecting');
    rerender('connected');
    expect(asks()).toBe(2);
    hear({ t: 'sync', strokes: [], studentsCanDraw: false, open: true, allowed: [] }, teacher);
    expect(state.current.strokes).toEqual([]);
  });
});

// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { decodeBoard, EMPTY_BOARD, type BoardState, type Drawer } from '@ab/client-core/board';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  DataSendOptions,
  RoomPresence,
  RoomStatus,
} from '@ab/web-kit/classroom/room/components/room-types';
import { useBoardSync } from './use-board-sync';

afterEach(() => vi.useRealTimers());

function fakeRoom(here: Drawer[] = []) {
  let presence: (e: RoomPresence) => void = () => undefined;
  const sendData = vi.fn(async (_bytes: Uint8Array, _opts: DataSendOptions) => undefined);
  const room = {
    sendData,
    onData: () => () => undefined,
    participants: () => here,
    onPresence: (l: (e: RoomPresence) => void) => {
      presence = l;
      return () => undefined;
    },
  };
  const join = (identity: string) => presence({ t: 'joined', who: { identity, role: 'guardian' } });
  return { room, sendData, join };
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

describe('useBoardSync: a board opened while the room is still connecting', () => {
  const me = { identity: 't', role: 'teacher' as const };

  function joining() {
    const { room, sendData } = fakeRoom();
    const state = { current: open };
    const { result, rerender } = renderHook(
      ({ status }: { status: RoomStatus }) =>
        useBoardSync({ room, status, me, state, dispatch: vi.fn() }),
      { initialProps: { status: 'connecting' } },
    );
    const sent = () => sendData.mock.calls.map(([bytes, { to }]) => [decodeBoard(bytes)?.t, to]);
    return { send: result.current, sent, to: (status: RoomStatus) => rerender({ status }) };
  }

  it('waits for the connection and then goes to everyone, before the board so far is asked', () => {
    const { send, sent, to } = joining();
    send({ t: 'open', open: true });
    expect(sent()).toEqual([]);
    to('connected');
    expect(sent()).toEqual([
      ['open', undefined],
      ['sync-request', undefined],
    ]);
  });

  it('is sent once: a reconnect neither repeats it nor holds what follows', () => {
    const { send, sent, to } = joining();
    send({ t: 'open', open: true });
    to('connected');
    to('reconnecting');
    send({ t: 'clear' });
    to('connected');
    expect(sent().map(([t]) => t)).toEqual(['open', 'sync-request', 'clear']);
  });
});

describe('useBoardSync: a board changed before the others know of this newcomer', () => {
  const me = { identity: 't', role: 'teacher' as const };
  const family: Drawer = { identity: 'g', role: 'guardian' };

  function inRoom(pressedWhile: RoomStatus) {
    vi.useFakeTimers();
    const { room, sendData } = fakeRoom([family]);
    const state = { current: open };
    const { result, rerender, unmount } = renderHook(
      ({ status }: { status: RoomStatus }) =>
        useBoardSync({ room, status, me, state, dispatch: vi.fn() }),
      { initialProps: { status: pressedWhile } },
    );
    result.current({ t: 'open', open: true });
    rerender({ status: 'connected' });
    const toFamily = () => sendData.mock.calls.filter(([, { to }]) => to?.includes('g'));
    return { toFamily, unmount };
  }

  it.each<RoomStatus>(['connecting', 'connected'])(
    'opened while %s: those who were there first get it again within a second',
    (status) => {
      const { toFamily } = inRoom(status);
      expect(toFamily()).toEqual([]);
      vi.advanceTimersByTime(1000);
      expect(toFamily().map(([bytes]) => decodeBoard(bytes))).toEqual([
        expect.objectContaining({ t: 'sync', open: true }),
      ]);
    },
  );

  it('is not sent again once this viewer has left', () => {
    const { toFamily, unmount } = inRoom('connected');
    unmount();
    vi.advanceTimersByTime(20_000);
    expect(toFamily()).toEqual([]);
  });
});

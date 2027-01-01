// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { decodeBoard, EMPTY_BOARD, type BoardState } from '@ab/client-core/board';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  DataSendOptions,
  RoomPresence,
} from '@ab/web-kit/classroom/room/components/room-types';
import { useBoardSync } from './use-board-sync';

afterEach(() => vi.useRealTimers());

function fakeRoom() {
  let presence: (e: RoomPresence) => void = () => undefined;
  const sendData = vi.fn(async (_bytes: Uint8Array, _opts: DataSendOptions) => undefined);
  const room = {
    sendData,
    onData: () => () => undefined,
    participants: () => [],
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

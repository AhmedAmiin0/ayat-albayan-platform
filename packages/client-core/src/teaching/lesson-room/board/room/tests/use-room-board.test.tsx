// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { decodeBoard, useRoomBoard, type BoardTransport, type RoomBoardInput } from '..';

function transport() {
  const send = vi.fn<BoardTransport['send']>();
  const t: BoardTransport = {
    send,
    listen: () => () => undefined,
    presence: () => () => undefined,
  };
  return { t, sent: () => send.mock.calls.map(([bytes]) => decodeBoard(bytes)?.t) };
}

const input = (o: Partial<RoomBoardInput> & Pick<RoomBoardInput, 'transport'>): RoomBoardInput => ({
  me: { identity: 't', role: 'teacher' },
  connected: true,
  ...o,
});

describe('useRoomBoard', () => {
  it('asks for the board once connected, not before', () => {
    const { t, sent } = transport();
    const { rerender } = renderHook((p: RoomBoardInput) => useRoomBoard(p), {
      initialProps: input({ transport: t, connected: false }),
    });
    expect(sent()).toEqual([]);
    rerender(input({ transport: t }));
    expect(sent()).toEqual(['sync-request']);
  });

  it('waits for a known identity', () => {
    const { t, sent } = transport();
    renderHook(() => useRoomBoard(input({ transport: t, me: { identity: '', role: 'teacher' } })));
    expect(sent()).toEqual([]);
  });

  it('says what this viewer may do and follows its own actions', () => {
    const { t } = transport();
    const { result } = renderHook(() => useRoomBoard(input({ transport: t })));
    expect(result.current).toMatchObject({ canDraw: true, canManage: true, canAllow: true });
    act(() => result.current.store.setOpen(true));
    expect(result.current.board.open).toBe(true);
  });

  it('a guardian may not draw until allowed; a rejoin starts a new board', () => {
    const { t } = transport();
    const guardian = { identity: 'p1', role: 'guardian' as const };
    const { result, rerender } = renderHook((p: RoomBoardInput) => useRoomBoard(p), {
      initialProps: input({ transport: t, me: guardian }),
    });
    expect(result.current).toMatchObject({ canDraw: false, canManage: false, canAllow: false });
    const first = result.current.store;
    rerender(input({ transport: t, me: { ...guardian, identity: 'p2' } }));
    expect(result.current.store).not.toBe(first);
    expect(result.current.store.me.identity).toBe('p2');
  });
});

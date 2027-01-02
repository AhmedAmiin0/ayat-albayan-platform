// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { boardReducer, EMPTY_BOARD, type Drawer } from '@ab/client-core/board';
import { aStroke } from '@ab/shared/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeClient, tile } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { useRoom } from '@ab/web-kit/classroom/room/livekit/use-room';
import { from, joinAs, sent } from './board-fixture';
import { useBoard } from './use-board';

const TEACHER: Drawer = { identity: 'me', role: 'teacher' };
const ADMIN = { identity: 'a', role: 'admin' } as const;
const STUDENT = { identity: 's', role: 'guest' } as const;
const FAMILY = { identity: 'g', role: 'guardian' } as const;
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** The teacher's board in a room where a guardian already sits. */
function teaching() {
  const client = fakeClient({ tiles: [tile({ key: 'me', isLocal: true, role: 'teacher' })] });
  client.presence({ t: 'joined', who: FAMILY });
  const join = joinAs('teacher');
  const make = () => client;
  const { result } = renderHook(() => useBoard({ room: useRoom(join, make), role: 'teacher' }));
  const does = (job: (board: typeof result.current) => void) => act(() => job(result.current));
  const reconnecting = () => act(() => client.push({ status: 'reconnecting' }));
  const connected = () => act(() => client.push({ status: 'connected' }));
  return { client, result, does, reconnecting, connected };
}

/** The guardian's board after all that was sent to it, or only after what came past `skip`. */
const familyBoard = (client: ReturnType<typeof fakeClient>, skip = 0) =>
  sent(client)
    .slice(skip)
    .filter(({ to }) => to?.includes(FAMILY.identity) ?? true)
    .flatMap(({ msg }) => msg ?? [])
    .reduce((board, msg) => boardReducer(board, { msg, from: TEACHER }), EMPTY_BOARD);

describe('useBoard: the web teacher right after joining', () => {
  it('a line still being drawn when it is sent again has no point twice', () => {
    const { client, result, does } = teaching();
    does((board) => board.toggleVisible());
    wait(800);
    does((board) => board.pen.begin(0.1, 0.1));
    Array.from({ length: 29 }, (_, i) => i + 1).forEach((i) => {
      wait(16);
      does((board) => board.pen.extend(0.1 + i / 100, 0.1));
    });
    does((board) => board.pen.end());
    wait(20_000);
    expect(result.current.state.strokes[0]?.pts).toHaveLength(60);
    expect(familyBoard(client)).toEqual(result.current.state);
  });

  it('the greeting of an admin who holds an older copy does not close what was just opened', () => {
    const { client, result, does } = teaching();
    does((board) => board.toggleVisible());
    const line = aStroke().by('a').build();
    const now = { strokes: [line], studentsCanDraw: true, open: true, allowed: [] };
    act(() => from(client, ADMIN)({ t: 'sync', ...now, open: false }));
    expect(result.current.state).toEqual(now);
    act(() => from(client, ADMIN)({ t: 'open', open: false }));
    expect(result.current.state).toEqual({ ...now, open: false });
  });
});

describe('useBoard: the web teacher after a reconnect', () => {
  it('a board cleared and closed while it reconnects is cleared and closed for the family', () => {
    const { client, result, does, reconnecting, connected } = teaching();
    does((board) => board.toggleVisible());
    does((board) => board.pen.begin(0.1, 0.1));
    does((board) => board.pen.end());
    wait(15_000);
    reconnecting();
    const before = sent(client).length;
    does((board) => board.clear());
    does((board) => board.toggleVisible());
    expect(sent(client)).toHaveLength(before);
    connected();
    expect(familyBoard(client)).toEqual(result.current.state);
    expect(familyBoard(client).open).toBe(false);
  });

  it('a line drawn while it reconnects, and lost on the way back, comes again', () => {
    const { client, result, does, reconnecting, connected } = teaching();
    wait(15_000);
    reconnecting();
    does((board) => board.pen.begin(0.1, 0.1));
    does((board) => board.pen.end());
    connected();
    const lost = sent(client).length;
    wait(1000);
    expect(familyBoard(client, lost).strokes).toEqual(result.current.state.strokes);
  });

  it('says again only the new line: no student’s line and no flag of an old copy', () => {
    const { client, does, reconnecting, connected } = teaching();
    does((board) => board.setStudentsCanDraw(true));
    act(() => from(client, STUDENT)({ t: 'draw', stroke: aStroke().by('s').build() }));
    wait(15_000);
    reconnecting();
    connected();
    does((board) => board.pen.begin(0.1, 0.1));
    does((board) => board.pen.end());
    const before = sent(client).length;
    wait(20_000);
    const again = sent(client).slice(before);
    expect(new Set(again.map(({ msg }) => msg?.t))).toEqual(new Set(['strokes']));
    expect(familyBoard(client, before).strokes.map((s) => s.by)).toEqual(['me']);
  });
});

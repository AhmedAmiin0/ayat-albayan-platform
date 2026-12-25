import type { RoomJoinResult } from '@ab/schedule';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { ClassroomRoom } from '@ab/web-kit/classroom/room/components/ClassroomRoom';
import type { RoomClient } from '@ab/web-kit/classroom/room/components/room-types';
import { ENGINE_LOAD_MS, lazyRoom } from '@ab/web-kit/classroom/room/engine/lazy-room';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';

const JOIN: RoomJoinResult = {
  url: 'wss://lk.test',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
};
const E = t.classroom.error;
type Load = () => Promise<() => RoomClient>;

const offline: Load = () => Promise.reject(new TypeError('Failed to fetch'));
const stalls: Load = () => new Promise(() => undefined);

function open(load: Load) {
  const onRejoin = vi.fn();
  const make = () => lazyRoom(load);
  render(<ClassroomRoom join={JOIN} make={make} onRejoin={onRejoin} />);
  return { onRejoin };
}

const rejoin = () => fireEvent.click(screen.getByRole('button', { name: t.classroom.rejoin }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('a call SDK that could not be downloaded', () => {
  it('names the connection, and «join again» reloads: the browser may keep the failure', async () => {
    const { onRejoin } = open(offline);
    expect(await screen.findByText(E.engine_load)).toBeTruthy();
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    rejoin();
    expect(reload).toHaveBeenCalledOnce();
    expect(onRejoin).not.toHaveBeenCalled();
  });

  it('does not reload while still offline: the page would give way to the browser’s error', async () => {
    const { onRejoin } = open(offline);
    expect(await screen.findByText(E.engine_load)).toBeTruthy();
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    rejoin();
    expect(reload).not.toHaveBeenCalled();
    expect(onRejoin).toHaveBeenCalledOnce();
  });

  it('says the same of a download that stalls, where every import waits on it', async () => {
    vi.useFakeTimers();
    open(stalls);
    await act(() => vi.advanceTimersByTimeAsync(ENGINE_LOAD_MS));
    expect(screen.getByText(t.classroom.joining)).toBeTruthy();
    await act(() => vi.advanceTimersByTimeAsync(ENGINE_LOAD_MS));
    expect(screen.getByText(E.engine_load)).toBeTruthy();
  });

  it('joins by itself when the second try gets it', async () => {
    const client = fakeClient();
    const load = vi
      .fn<Load>()
      .mockImplementationOnce(offline)
      .mockResolvedValue(() => client);
    open(load);
    await vi.waitFor(() => expect(client.connect).toHaveBeenCalledWith('wss://lk.test', 'tok'));
    expect(screen.queryByText(E.engine_load)).toBeNull();
  });

  it('never blames the microphone for a tap made meanwhile', async () => {
    let lose: (cause: unknown) => void = () => undefined;
    const lost: Load = () =>
      new Promise((_resolve, reject) => {
        lose = reject;
      });
    const load = vi.fn<Load>().mockImplementationOnce(lost).mockImplementation(stalls);
    open(load);
    fireEvent.click(screen.getByRole('button', { name: t.classroom.micOn }));
    await act(async () => lose(new TypeError('Failed to fetch')));
    expect(load).toHaveBeenCalledTimes(2);
    expect(screen.getByText(t.classroom.joining)).toBeTruthy();
    expect(screen.queryByText(E.device_missing)).toBeNull();
  });
});

it('a server that refused the join still rejoins with a fresh token, without a reload', async () => {
  const client = fakeClient({ status: 'connecting' });
  client.connect.mockRejectedValue(new Error('boom'));
  const { onRejoin } = open(() => Promise.resolve(() => client));
  expect(await screen.findByText(E.connect_failed)).toBeTruthy();
  rejoin();
  expect(onRejoin).toHaveBeenCalledOnce();
});

import { act, renderHook } from '@testing-library/react-native';
import type { RoomHost } from '../host-types';
import { useHostPanel } from '../use-host-panel';

// The lesson ends at 17:00; the server says the end for everyone opens at 16:50.
const OPENS = '2026-10-05T16:50:00.000Z';
const ENDS = '2026-10-05T17:00:00.000Z';

const host = (): RoomHost => ({
  mute: jest.fn(),
  muteAll: jest.fn(),
  remove: jest.fn(),
  end: jest.fn(async () => ({ endedAt: OPENS, reopen_until: ENDS, server_now: OPENS })),
});

const panelAt = async (iso: string, opens: { at?: string } = { at: OPENS }) => {
  const endOpensAt = opens.at;
  jest.setSystemTime(new Date(iso));
  const onEnded = jest.fn();
  const h = host();
  const view = await renderHook(() =>
    useHostPanel({ host: h, me: 'teacher', tiles: [], onEnded, endOpensAt }),
  );
  return { ...view, onEnded, h };
};

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

test('«إنهاء الحلقة للجميع» is hidden before end_opens_at and shown from it, by a UI timer', async () => {
  const { result } = await panelAt('2026-10-05T16:09:00.000Z');
  expect(result.current.canEnd).toBe(false);
  await act(async () => {
    jest.advanceTimersByTime(41 * 60_000);
  });
  expect(result.current.canEnd).toBe(true);
});

test('shown at once after end_opens_at, and kept for an older server without it', async () => {
  expect((await panelAt('2026-10-05T16:55:00.000Z')).result.current.canEnd).toBe(true);
  expect((await panelAt('2026-10-05T16:09:00.000Z', {})).result.current.canEnd).toBe(true);
});

test('never for the family, whatever the time', async () => {
  jest.setSystemTime(new Date('2026-10-05T16:55:00.000Z'));
  const { result } = await renderHook(() =>
    useHostPanel({ host: null, me: 'guest', tiles: [], onEnded: jest.fn(), endOpensAt: OPENS }),
  );
  expect(result.current.canEnd).toBe(false);
});

test('an end hands the ended screen until when the room may reopen', async () => {
  const { result, onEnded, h } = await panelAt('2026-10-05T16:55:00.000Z');
  await act(async () => {
    result.current.confirmEnd();
  });
  expect(h.end).toHaveBeenCalledTimes(1);
  expect(onEnded).toHaveBeenCalledWith(ENDS);
});

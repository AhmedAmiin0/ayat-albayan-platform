import type { RoomJoinResult } from '@ab/schedule';
import { afterAll, beforeEach, expect, it, vi } from 'vitest';
import { openRoomEngine, warmRoomEngine } from '@ab/web-kit/classroom/room/engine';

const loads = vi.hoisted((): string[] => []);
/** Both downloads stall until the file is done. */
const line = vi.hoisted(() => {
  let arrive: (engines: object) => void = () => undefined;
  const download = new Promise<object>((resolve) => {
    arrive = resolve;
  });
  return { download, arrive };
});
vi.mock('@ab/web-kit/classroom/room/agora', () => {
  loads.push('agora');
  return line.download;
});
vi.mock('@ab/web-kit/classroom/room/livekit/livekit-room', () => {
  loads.push('livekit');
  return line.download;
});

const LIVEKIT: RoomJoinResult = { url: '', token: 'tok', room: 'lesson-1', role: 'teacher' };
const AGORA: RoomJoinResult = {
  ...LIVEKIT,
  agora: { app_id: 'app-1', uid: 1, identity: 'teacher-1', pass: 'pass-1' },
};
const LAST = 'ab.classroom.engine';

const joins = (join: RoomJoinResult) => openRoomEngine(join).connect('', 'tok');

beforeEach(() => localStorage.clear());
afterAll(() => line.arrive({ openAgoraRoom: vi.fn(), createLivekitRoom: vi.fn() }));

it('a page that knows no room yet fetches the engine of this browser’s last room', async () => {
  localStorage.setItem(LAST, 'agora');
  warmRoomEngine();
  await vi.waitFor(() => expect(loads).toEqual(['agora']));
});

it('and LiveKit’s when there was none, or none that it knows', async () => {
  localStorage.setItem(LAST, 'webex');
  warmRoomEngine();
  await vi.waitFor(() => expect(loads).toEqual(['agora', 'livekit']));
});

it('gives Agora’s larger download the time that LiveKit’s has at the same speed', async () => {
  vi.useFakeTimers();
  const failed: string[] = [];
  const agora = joins(AGORA).catch(() => failed.push('agora'));
  expect(localStorage.getItem(LAST)).toBe('agora');
  const livekit = joins(LIVEKIT).catch(() => failed.push('livekit'));
  expect(localStorage.getItem(LAST)).toBe('livekit');
  await vi.advanceTimersByTimeAsync(14_000);
  expect(failed).toEqual(['livekit']);
  await vi.advanceTimersByTimeAsync(22_000);
  expect(failed).toEqual(['livekit', 'agora']);
  await Promise.all([agora, livekit]);
  vi.useRealTimers();
});

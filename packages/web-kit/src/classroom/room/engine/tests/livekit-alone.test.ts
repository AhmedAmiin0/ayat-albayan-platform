import type { RoomJoinResult } from '@ab/schedule';
import { renderHook } from '@testing-library/react';
import type * as LiveKit from 'livekit-client';
import { expect, it, vi } from 'vitest';
import { openRoomEngine, useWarmRoomEngine } from '@ab/web-kit/classroom/room/engine';

const loads = vi.hoisted((): string[] => []);
const open = vi.hoisted(() => vi.fn());
vi.mock('agora-rtc-sdk-ng/esm', () => {
  loads.push('agora');
  return {};
});
vi.mock('livekit-client', async (orig) => {
  loads.push('livekit');
  const sdk = await orig<typeof LiveKit>();
  class Room extends sdk.Room {
    constructor() {
      super();
      open();
    }
  }
  return { ...sdk, Room };
});

const JOIN: RoomJoinResult = {
  url: 'wss://lk.test',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
};

it('a room on LiveKit, and a page with no join yet, never load Agora', async () => {
  renderHook(() => useWarmRoomEngine());
  await vi.waitFor(() => expect(loads).toEqual(['livekit']), { timeout: 15_000 });
  openRoomEngine(JOIN);
  await vi.waitFor(() => expect(open).toHaveBeenCalledOnce(), { timeout: 15_000 });
  expect(loads).toEqual(['livekit']);
});

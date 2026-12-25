import type { RoomJoinResult } from '@ab/schedule';
import { renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { openRoomEngine, useWarmRoomEngine } from '@ab/web-kit/classroom/room/engine';
import { sdk } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';

const loads = vi.hoisted((): string[] => []);
vi.mock('agora-rtc-sdk-ng/esm', async () => {
  loads.push('agora');
  const { sdkModule } = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return sdkModule;
});
vi.mock('livekit-client', () => {
  loads.push('livekit');
  return {};
});

const JOIN: RoomJoinResult = {
  url: '',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
  agora: { app_id: 'app-1', uid: 1, identity: 'teacher-1', pass: 'pass-1' },
};

it('a room on Agora warms and opens Agora alone, only once it is asked for', async () => {
  expect(loads).toEqual([]);
  renderHook(() => useWarmRoomEngine(JOIN));
  const room = openRoomEngine(JOIN);
  await vi.waitFor(() => expect(sdk.clients()).toHaveLength(1), { timeout: 15_000 });
  expect(loads).toEqual(['agora']);
  room.disconnect();
  expect(room.snapshot().status).toBe('ended');
});

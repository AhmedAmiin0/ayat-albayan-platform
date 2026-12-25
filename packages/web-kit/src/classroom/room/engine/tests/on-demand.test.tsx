import type { RoomJoinResult } from '@ab/schedule';
import { render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import '@ab/web-kit';
import { ClassroomRoom } from '@ab/web-kit/room';

const sdk = vi.hoisted(() => ({ loads: 0, connect: vi.fn(() => Promise.resolve()) }));

vi.mock('livekit-client', async () => {
  sdk.loads += 1;
  const { livekitClient } = await import('./livekit-client.fixture');
  return livekitClient(sdk.connect);
});

const JOIN: RoomJoinResult = {
  url: 'wss://lk.test',
  token: 'tok',
  room: 'lesson-1',
  role: 'teacher',
};

describe('livekit-client on the web', () => {
  it('stays out of every page until a room opens, then connects through it', async () => {
    expect(sdk.loads).toBe(0);
    render(<ClassroomRoom join={JOIN} />);
    await waitFor(() => expect(sdk.connect).toHaveBeenCalledWith('wss://lk.test', 'tok'));
    expect(sdk.loads).toBe(1);
  });
});

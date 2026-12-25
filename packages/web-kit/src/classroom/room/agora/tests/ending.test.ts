import { ApiError } from '@ab/client-core';
import { describe, expect, it, vi } from 'vitest';
import { openRoom } from '@ab/web-kit/classroom/room/agora/testing/agora-room.fixture';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const fake = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return fake.sdkModule;
});

const MOVED = new ApiError(409, { code: 'room_moved' });

async function connected() {
  const page = openRoom();
  await page.connect();
  const ends = (status: string) =>
    vi.waitFor(() => expect(page.room.snapshot().status).toBe(status));
  return { ...page, ends };
}

describe('how an Agora call ends', () => {
  it('comes back after a lost network', async () => {
    const { room, client } = await connected();
    client.turns('RECONNECTING');
    expect(room.snapshot().status).toBe('reconnecting');
    client.turns('CONNECTED');
    expect(room.snapshot().status).toBe('connected');
  });

  it('a closed channel is a moved room or an ended one, as the api says', async () => {
    const moved = await connected();
    moved.api.token.mockRejectedValue(MOVED);
    moved.client.turns('DISCONNECTED', 'CHANNEL_BANNED');
    await moved.ends('moved');
    const ended = await connected();
    ended.api.token.mockRejectedValue(new ApiError(410, { code: 'lesson_ended' }));
    ended.client.turns('DISCONNECTED', 'CHANNEL_BANNED');
    await ended.ends('closed');
  });

  it('a banned seat was removed', async () => {
    const { client, ends } = await connected();
    client.turns('DISCONNECTED', 'UID_BANNED');
    await ends('removed');
    expect(client.publish.mock.calls.every(([track]) => track.closed)).toBe(true);
  });

  it('a network lost for good is a plain end', async () => {
    const { client, ends } = await connected();
    client.turns('DISCONNECTED', 'NETWORK_ERROR');
    await ends('ended');
  });

  it('learns of a move from the people route before Agora says anything', async () => {
    const { api, client, ends } = await connected();
    api.people.mockRejectedValue(MOVED);
    client.comes(11);
    await ends('moved');
    expect(client.leave).toHaveBeenCalledOnce();
  });

  it('takes its next token when Agora warns, and ends when the api gives none', async () => {
    const { api, client, ends } = await connected();
    client.emit('token-privilege-will-expire');
    await vi.waitFor(() => expect(client.renewToken).toHaveBeenCalledWith('next-token'));
    api.token.mockRejectedValue(MOVED);
    client.emit('token-privilege-will-expire');
    await ends('moved');
  });
});

import { createClient } from 'agora-rtc-sdk-ng/esm';
import { ApiError } from '@ab/client-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renewTokens } from '@ab/web-kit/classroom/room/agora/seat';
import { sdk } from '@ab/web-kit/classroom/room/agora/testing/fake-sdk';

vi.mock('agora-rtc-sdk-ng/esm', async () => {
  const { sdkModule } = await import('@ab/web-kit/classroom/room/agora/testing/fake-sdk');
  return sdkModule;
});

function open(token: () => Promise<string>) {
  const refused = vi.fn();
  renewTokens(createClient(), { token, refused });
  const client = sdk.main();
  client.emit('token-privilege-will-expire');
  return { client, refused };
}

describe('renewing a token', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sdk.reset();
  });
  afterEach(() => void vi.useRealTimers());

  it('hands the next token over when Agora warns', async () => {
    const { client } = open(() => Promise.resolve('next'));
    await vi.advanceTimersByTimeAsync(0);
    expect(client.renewToken).toHaveBeenCalledExactlyOnceWith('next');
  });

  it('tries again while the api does not answer', async () => {
    const token = vi.fn(() => Promise.resolve('next'));
    token.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    const { client, refused } = open(token);
    await vi.advanceTimersByTimeAsync(4000);
    expect(client.renewToken).toHaveBeenCalledExactlyOnceWith('next');
    expect(refused).not.toHaveBeenCalled();
  });

  it('stops at the api’s refusal, and at the token’s end', async () => {
    const moved = new ApiError(409, { code: 'room_moved' });
    const over = open(() => Promise.reject(moved));
    await vi.advanceTimersByTimeAsync(0);
    expect(over.refused).toHaveBeenCalledExactlyOnceWith(moved);

    sdk.reset();
    const token = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    open(token);
    await vi.advanceTimersByTimeAsync(120_000);
    expect(token).toHaveBeenCalledTimes(7);
  });
});

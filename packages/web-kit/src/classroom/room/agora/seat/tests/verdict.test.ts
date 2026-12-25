import { ApiError } from '@ab/client-core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { endOf, isRefusal, verdictOf } from '@ab/web-kit/classroom/room/agora/seat';

const refusal = (status: number, code: string) => new ApiError(status, { code });
const says = (error: Error) => () => Promise.reject(error);

describe('what the api’s refusal says of the room', () => {
  it.each([
    [refusal(409, 'room_moved'), 'moved'],
    [refusal(410, 'lesson_ended'), 'closed'],
    [refusal(410, 'meeting_ended'), 'closed'],
    [refusal(403, 'removed_from_room'), 'removed'],
    [refusal(403, 'share_not_allowed'), null],
    [refusal(401, 'pass_invalid'), 'expired'],
    [refusal(500, 'internal'), null],
    [new TypeError('Failed to fetch'), null],
  ])('%s → %s', (error, status) => {
    expect(verdictOf(error)).toBe(status);
  });

  it('is final for a refusal, not for a failure', () => {
    const final = [401, 403, 409, 410, 429, 500].map((status) => isRefusal(refusal(status, 'x')));
    expect(final).toEqual([true, true, true, true, false, false]);
    expect(isRefusal(new TypeError('Failed to fetch'))).toBe(false);
  });
});

describe('what a dropped call means', () => {
  afterEach(() => void vi.useRealTimers());

  it('needs no question when the seat was banned or taken', async () => {
    const ask = vi.fn(() => Promise.resolve('token'));
    expect(await endOf('UID_BANNED', ask)).toBe('removed');
    expect(await endOf('UID_CONFLICT', ask)).toBe('duplicate');
    expect(ask).not.toHaveBeenCalled();
  });

  it('asks why the channel was closed', async () => {
    expect(await endOf('CHANNEL_BANNED', says(refusal(409, 'room_moved')))).toBe('moved');
    expect(await endOf('CHANNEL_BANNED', says(refusal(410, 'lesson_ended')))).toBe('closed');
    expect(await endOf('CHANNEL_BANNED', says(new TypeError('offline')))).toBe('closed');
  });

  it('is a plain lost call when the network went for good', async () => {
    expect(await endOf('NETWORK_ERROR', says(new TypeError('offline')))).toBe('ended');
    expect(await endOf(undefined, () => Promise.resolve('token'))).toBe('ended');
  });

  it('still learns of a move that happened while the page was offline', async () => {
    expect(await endOf('NETWORK_ERROR', says(refusal(409, 'room_moved')))).toBe('moved');
  });

  it('is an entry that ran out when the pass did', async () => {
    expect(await endOf(undefined, says(refusal(401, 'pass_invalid')))).toBe('expired');
  });

  it('does not wait for an answer that never comes', async () => {
    vi.useFakeTimers();
    const end = endOf('NETWORK_ERROR', () => new Promise(() => undefined));
    await vi.advanceTimersByTimeAsync(5000);
    expect(await end).toBe('ended');
  });
});

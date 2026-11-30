import { afterEach, describe, expect, it, vi } from 'vitest';
import { muteFor } from './mute-api';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', () => ({
  call: (request: unknown) => mockApi.call(request),
}));

describe('muteFor', () => {
  afterEach(() => mockApi.reset());

  it('posts {source} to the lesson or the meeting route; null for any other room', async () => {
    await muteFor('lesson-L1')?.({ identity: 'guest-1', source: 'microphone' });
    expect(mockApi.writes().at(-1)).toEqual({
      method: 'POST',
      path: '/lessons/L1/room/participants/guest-1/mute',
      body: { source: 'microphone' },
    });
    await muteFor('meeting-M1')?.({ identity: 'guest-1', source: 'camera' });
    expect(mockApi.writes().at(-1)).toEqual({
      method: 'POST',
      path: '/meetings/M1/participants/guest-1/mute',
      body: { source: 'camera' },
    });
    expect(muteFor('other')).toBeNull();
  });
});

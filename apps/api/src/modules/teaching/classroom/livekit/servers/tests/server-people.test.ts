import { describe, expect, it } from 'vitest';
import type { FetchLike } from '@/common/infra/http/failure';
import { twirpAnswer } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import { ServerPeople } from '@/modules/teaching/classroom/livekit/servers';
import { CLOUD, CLOUD_HOST, failingOn, peopleOn, ROOM } from './room-servers.fakes';

const look = (http: FetchLike) => new ServerPeople(http).look(CLOUD, ROOM);

describe('ServerPeople.look', () => {
  it('people inside, or a room with only a recorder in it', async () => {
    expect(await look(peopleOn(CLOUD_HOST))).toBe('people');
    const recorder = { participants: [{ identity: 'EG_1', kind: 'EGRESS' }] };
    expect(await look(async () => twirpAnswer(200, recorder))).toBe('empty');
  });

  it('no such room is an empty one; another 404 is no answer', async () => {
    expect(await look(failingOn(CLOUD_HOST, 404, 'not_found'))).toBe('empty');
    expect(await look(failingOn(CLOUD_HOST, 404, 'bad_route'))).toBe('silent');
  });

  it.each([401, 403, 429])('%i: LiveKit refuses this project', async (status) => {
    expect(await look(failingOn(CLOUD_HOST, status, 'x'))).toBe('refused');
  });

  it('a server error or no connection is no answer', async () => {
    expect(await look(failingOn(CLOUD_HOST, 503, 'unavailable'))).toBe('silent');
    expect(await look(() => Promise.reject(new TypeError('fetch failed')))).toBe('silent');
  });
});

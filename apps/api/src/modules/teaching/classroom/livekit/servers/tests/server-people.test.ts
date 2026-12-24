import { describe, expect, it, vi } from 'vitest';
import type { FetchLike } from '@/common/infra/http/failure';
import { sentBody, twirpAnswer } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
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

  it.each([401, 403])('%i: LiveKit refuses this project', async (status) => {
    expect(await look(failingOn(CLOUD_HOST, status, 'x'))).toBe('refused');
  });

  it('a server error, too many calls or no connection is no answer', async () => {
    expect(await look(failingOn(CLOUD_HOST, 429, 'resource_exhausted'))).toBe('silent');
    expect(await look(failingOn(CLOUD_HOST, 503, 'unavailable'))).toBe('silent');
    expect(await look(() => Promise.reject(new TypeError('fetch failed')))).toBe('silent');
  });
});

describe('ServerPeople.lookTwice', () => {
  const twice = (http: FetchLike) => new ServerPeople(http).lookTwice(CLOUD, ROOM);
  const inside = { participants: [{ identity: 'teacher-1' }] };

  it('one lost answer is asked again', async () => {
    const http = vi.fn<FetchLike>(async () => twirpAnswer(200, inside));
    http.mockResolvedValueOnce(twirpAnswer(503, { code: 'unavailable' }));
    expect(await twice(http)).toBe('people');
    expect(http).toHaveBeenCalledTimes(2);
  });

  it('two lost answers are no answer; a clear one is not asked again', async () => {
    expect(await twice(failingOn(CLOUD_HOST, 503, 'unavailable'))).toBe('silent');
    const http = peopleOn();
    expect(await twice(http)).toBe('empty');
    expect(http).toHaveBeenCalledTimes(1);
  });
});

describe('ServerPeople.closeRoom', () => {
  const close = (http: FetchLike) => new ServerPeople(http).closeRoom(CLOUD, ROOM);

  it('deletes the room on that server; one already gone is done', async () => {
    const http = peopleOn();
    await close(http);
    const [url, init] = http.mock.calls[0] ?? [];
    expect(url).toBe(`https://${CLOUD_HOST}/twirp/livekit.RoomService/DeleteRoom`);
    expect(sentBody(init)).toEqual({ room: ROOM });
    await expect(close(failingOn(CLOUD_HOST, 404, 'not_found'))).resolves.toBeUndefined();
  });

  it('any other failure throws', async () => {
    await expect(close(failingOn(CLOUD_HOST, 503, 'unavailable'))).rejects.toThrow('livekit 503');
  });
});

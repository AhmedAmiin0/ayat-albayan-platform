import { afterEach, describe, expect, it, vi } from 'vitest';
import { participantsAnswer } from '@/modules/teaching/classroom/livekit/livekit-twirp';
import { twirpCall } from '@/modules/teaching/classroom/livekit/servers';
import { ROOM } from './room-servers.fakes';

const config = {
  url: 'wss://academy.livekit.cloud/',
  apiKey: 'APIcloud',
  apiSecret: 'the-livekit-cloud-secret',
};
const call = {
  method: 'livekit.RoomService/ListParticipants',
  body: { room: ROOM },
  grant: { roomAdmin: true, room: ROOM },
};
const answer = () => Response.json({ participants: [] });
const ASKED = 'https://academy.livekit.cloud/twirp/livekit.RoomService/ListParticipants';

describe('twirpCall', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('without a test transport it goes out through the global fetch, to the server given', async () => {
    const fetch = vi.fn(async (_url: string) => answer());
    vi.stubGlobal('fetch', fetch);
    const input = { config, transport: null, call, schema: participantsAnswer };
    expect(await twirpCall(input, new Date())).toEqual({ participants: [] });
    expect(fetch.mock.calls.map(([url]) => url)).toEqual([ASKED]);
  });

  it('a transport given is the only way out', async () => {
    const fetch = vi.fn(async () => answer());
    vi.stubGlobal('fetch', fetch);
    const transport = vi.fn(async () => answer());
    await twirpCall({ config, transport, call, schema: participantsAnswer }, new Date());
    expect(transport).toHaveBeenCalledOnce();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('a server that never answers ends at the call’s own deadline', async () => {
    const transport = (_url: string, init?: RequestInit) =>
      new Promise<Response>((_answer, fail) => {
        init?.signal?.addEventListener('abort', () => fail(new Error('aborted')));
      });
    const hung = { config, transport, call: { ...call, timeoutMs: 5 }, schema: participantsAnswer };
    await expect(twirpCall(hung, new Date())).rejects.toMatchObject({
      status: 504,
      code: 'timeout',
    });
  });
});

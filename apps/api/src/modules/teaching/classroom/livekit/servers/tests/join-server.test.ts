import { roleOfMeta } from '@ab/schedule';
import { describe, expect, it, vi } from 'vitest';
import { CONFIG, decode } from '@/modules/teaching/classroom/classroom.fakes';
import {
  JoinServer,
  type RoomPlace,
  type SeatAsk,
} from '@/modules/teaching/classroom/livekit/servers';
import { CLOUD, NOW, ROOM } from './room-servers.fakes';

// One seat on whichever server the room is on: a LiveKit token of that server, or Agora's.

const TAKEN = {
  agora: { app_id: 'app-1', uid: 1001, identity: 'guest-0123456789ab', pass: 'pass-1' },
  token: 'agora-token',
};
const person = {
  room: ROOM,
  role: 'guest' as const,
  name: 'سهيلة',
  identity: 'guest-0123456789ab',
  ttlSeconds: 900,
};
const ask: SeatAsk = { ...person, engines: ['agora'] };

function joinServer(place: RoomPlace, config: typeof CONFIG | null = CONFIG) {
  const admit = vi.fn(async () => place);
  const take = vi.fn(async () => TAKEN);
  return { admit, take, server: new JoinServer(config, { admit }, { take }) };
}

describe('JoinServer.seat', () => {
  it('asks for the room with our own server and what the client can run', async () => {
    const t = joinServer({ on: 'agora' });
    await t.server.seat(ask, NOW);
    expect(t.admit).toHaveBeenCalledWith({ room: ROOM, local: CONFIG, engines: ['agora'] }, NOW);
  });

  it('on LiveKit: the URL and a token of the server it is on, and no seat on Agora', async () => {
    const t = joinServer({ on: 'livekit', livekit: CLOUD });
    const seat = await t.server.seat(ask, NOW);
    expect(seat.url).toBe(CLOUD.url);
    expect(seat).not.toHaveProperty('agora');
    const claims = decode(seat.token, CLOUD.apiSecret);
    expect(claims).toMatchObject({ iss: CLOUD.apiKey, sub: ask.identity, validSignature: true });
    expect(claims.exp).toBe(NOW.getTime() / 1000 + 900);
    expect(roleOfMeta(claims.metadata)).toBe('guest');
    expect(t.take).not.toHaveBeenCalled();
  });

  it("on Agora: no URL, Agora's token and the seat's own object", async () => {
    const t = joinServer({ on: 'agora' });
    expect(await t.server.seat(ask, NOW)).toEqual({ url: '', ...TAKEN });
    expect(t.take).toHaveBeenCalledWith(person, NOW);
  });

  it('503 without LIVEKIT_*: any room may have to move to it', async () => {
    const t = joinServer({ on: 'agora' }, null);
    await expect(t.server.seat(ask, NOW)).rejects.toMatchObject({ status: 503 });
    expect(t.admit).not.toHaveBeenCalled();
  });
});

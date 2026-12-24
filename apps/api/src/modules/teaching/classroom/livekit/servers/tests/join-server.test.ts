import { describe, expect, it, vi } from 'vitest';
import type { LivekitEnv } from '@/config/env/env';
import { CONFIG, decode } from '@/modules/teaching/classroom/classroom.fakes';
import { TOKEN_TTL_S } from '@/modules/teaching/classroom/livekit/livekit-token';
import { type Joiner, JoinServer } from '@/modules/teaching/classroom/livekit/servers';
import type { RoomJoin } from '@/modules/teaching/classroom/livekit/servers/room-servers.types';
import { CLOUD, NOW, ROOM } from './room-servers.fakes';

const GUEST: Joiner = { room: ROOM, role: 'guest', name: 'سهيلة', caller: { joinLinkId: 'l1' } };
const STAFF: Joiner = { room: ROOM, role: 'teacher', name: 'أبرار', caller: { userId: 'u1' } };

const setup = (config: LivekitEnv | null = CONFIG, cloud?: LivekitEnv) => {
  const admit = vi.fn(async (_join: RoomJoin, local: LivekitEnv) => cloud ?? local);
  const server = new JoinServer(config, { admit });
  const personOf = async (over: Partial<Joiner> = {}) => {
    await server.pass({ ...GUEST, ...over }, NOW);
    return admit.mock.lastCall?.[0].person;
  };
  const lifeOf = async (joiner: Joiner) => {
    const { exp } = decode((await server.pass(joiner, NOW)).token);
    return exp - NOW.getTime() / 1000;
  };
  return { server, admit, personOf, lifeOf };
};

describe('JoinServer: who is joining', () => {
  it('one person is the same at each of their joins, and is not named', async () => {
    const { personOf } = setup();
    const first = await personOf();
    expect(first).toMatch(/^[0-9a-f]{16}$/);
    expect(await personOf()).toBe(first);
  });

  it('two people of one name are two when what they join with differs', async () => {
    const { personOf } = setup();
    const others = [
      await personOf(),
      await personOf({ caller: { joinLinkId: 'l2' } }),
      await personOf({ caller: { userId: 'l1' } }),
      await personOf({ caller: { key: 'l1' } }),
      await personOf({ name: 'مريم' }),
      await personOf({ role: 'guardian' }),
    ];
    expect(new Set(others).size).toBe(others.length);
  });
});

describe('JoinServer: the token', () => {
  it('is for the server the room is on, with a fresh identity it also answers', async () => {
    const { server } = setup(CONFIG, CLOUD);
    const pass = await server.pass(STAFF, NOW);
    const claims = decode(pass.token);
    expect(pass.url).toBe(CLOUD.url);
    expect(claims).toMatchObject({ iss: CLOUD.apiKey, sub: pass.identity, name: 'أبرار' });
    expect((await server.pass(STAFF, NOW)).identity).not.toBe(pass.identity);
  });

  it('lives as long as asked, on either server', async () => {
    for (const { lifeOf } of [setup(), setup(CONFIG, CLOUD)]) {
      expect(await lifeOf(STAFF)).toBe(TOKEN_TTL_S);
      expect(await lifeOf({ ...GUEST, ttlSeconds: 15 * 60 })).toBe(15 * 60);
    }
  });

  it('503 without our own server, whatever LiveKit Cloud has', async () => {
    const { server, admit } = setup(null, CLOUD);
    await expect(server.pass(GUEST, NOW)).rejects.toThrow('classroom_not_configured');
    expect(admit).not.toHaveBeenCalled();
  });
});

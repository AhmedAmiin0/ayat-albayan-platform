import { describe, expect, it, vi } from 'vitest';
import type { LivekitEnv } from '@/config/env/env';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { type Joiner, JoinServer } from '@/modules/teaching/classroom/livekit/servers';
import type { RoomJoin } from '@/modules/teaching/classroom/livekit/servers/room-servers.types';
import { ROOM } from './room-servers.fakes';

const GUEST: Joiner = { room: ROOM, role: 'guest', name: 'سهيلة', principal: { joinLinkId: 'l1' } };

const setup = (config: LivekitEnv | null = CONFIG) => {
  const admit = vi.fn(async (_join: RoomJoin, local: LivekitEnv) => local);
  const server = new JoinServer(config, { admit });
  const personOf = async (over: Partial<Joiner> = {}) => {
    await server.of({ ...GUEST, ...over });
    return admit.mock.lastCall?.[0].person;
  };
  return { server, admit, personOf };
};

describe('JoinServer: who is joining', () => {
  it('one person is the same at each of their joins, and is not named', async () => {
    const { personOf } = setup();
    const first = await personOf();
    expect(first).toMatch(/^[0-9a-f]{16}$/);
    expect(await personOf()).toBe(first);
  });

  it('two people of one name are two when their links differ, as in a group lesson', async () => {
    const { personOf } = setup();
    const others = [
      await personOf(),
      await personOf({ principal: { joinLinkId: 'l2' } }),
      await personOf({ principal: { userId: 'l1' } }),
      await personOf({ principal: undefined }),
      await personOf({ name: 'مريم' }),
      await personOf({ role: 'guardian' }),
    ];
    expect(new Set(others).size).toBe(others.length);
  });

  it('503 without our own server, whatever LiveKit Cloud has', () => {
    const { server, admit } = setup(null);
    expect(() => server.of(GUEST)).toThrow('classroom_not_configured');
    expect(admit).not.toHaveBeenCalled();
  });
});

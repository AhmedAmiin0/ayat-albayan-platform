import { describe, expect, it, vi } from 'vitest';
import type { RoomServer } from '@/modules/teaching/classroom/livekit/servers';
import { RoomControlRegistry } from '@/modules/teaching/classroom/engines/room-control.registry';
import { controlFake } from '@/modules/teaching/classroom/engines/room-control.fakes';
import { notConfigured } from '@/modules/teaching/classroom/join/join-gate';

const registry = (stored: RoomServer, on = { livekit: true, agora: true }) => {
  const livekit = controlFake({ configured: on.livekit });
  const agora = controlFake({ configured: on.agora });
  const currentOf = vi.fn(async () => stored);
  return {
    livekit,
    agora,
    currentOf,
    rooms: new RoomControlRegistry({ currentOf }, livekit, agora),
  };
};

describe('RoomControlRegistry', () => {
  it.each([
    ['local', 'livekit'],
    ['cloud', 'livekit'],
    ['agora', 'agora'],
  ] as const)('a room stored on %s is controlled through %s', async (stored, engine) => {
    const t = registry(stored);
    expect(await t.rooms.of('lesson-1')).toBe(t[engine]);
    expect(t.currentOf).toHaveBeenCalledWith('lesson-1');
  });

  it('all: only the servers whose keys are set', () => {
    const both = registry('local');
    expect(both.rooms.all()).toEqual([both.livekit, both.agora]);
    const one = registry('local', { livekit: true, agora: false });
    expect(one.rooms.all()).toEqual([one.livekit]);
  });

  it('is configured by LiveKit alone: any room may have to move to it', () => {
    expect(registry('local', { livekit: true, agora: false }).rooms.configured).toBe(true);
    expect(registry('agora', { livekit: false, agora: true }).rooms.configured).toBe(false);
  });

  it('assertConfigured: 503 classroom_not_configured until it is', () => {
    const { rooms } = registry('local', { livekit: false, agora: true });
    expect(() => rooms.assertConfigured()).toThrow(notConfigured());
    expect(() => registry('local').rooms.assertConfigured()).not.toThrow();
  });
});

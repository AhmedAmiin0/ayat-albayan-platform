import { describe, expect, it, vi } from 'vitest';
import {
  type RoomServer,
  RoomServerPins,
  type RoomServerRepo,
} from '@/modules/teaching/classroom/livekit/servers';
import { CLOUD, ROOM } from './room-servers.fakes';

const pins = (stored: RoomServer | null, cloud: typeof CLOUD | null = CLOUD) =>
  new RoomServerPins(cloud, {
    serverOf: vi.fn(async () => stored),
  } as unknown as RoomServerRepo);

describe('RoomServerPins', () => {
  it('currentOf is the stored server, and our own for a room never opened', async () => {
    expect(await pins('cloud').currentOf(ROOM)).toBe('cloud');
    expect(await pins('agora').currentOf(ROOM)).toBe('agora');
    expect(await pins(null).currentOf(ROOM)).toBe('local');
  });

  it('a Cloud room is on our server once the Cloud keys are gone: joins go there', async () => {
    expect(await pins('cloud', null).currentOf(ROOM)).toBe('local');
    expect(await pins('agora', null).currentOf(ROOM)).toBe('agora');
  });

  it('cloudOf answers settings only for a room on LiveKit Cloud', async () => {
    expect(await pins('cloud').cloudOf(ROOM)).toBe(CLOUD);
    expect(await pins('agora').cloudOf(ROOM)).toBeNull();
    expect(await pins('local').cloudOf(ROOM)).toBeNull();
  });
});

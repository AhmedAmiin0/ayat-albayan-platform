// Test fixtures of the room controls (not shipped; excluded from the build by *.fakes.ts).
import { vi } from 'vitest';
import type { AgoraError, Seat } from '@/modules/teaching/classroom/agora';
import type { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import type { Probe, RoomServer } from '@/modules/teaching/classroom/livekit/servers';
import { AgoraRoomControl } from './room-control.agora.adapter';
import { LivekitRoomControl } from './room-control.livekit.adapter';
import type { LiveRoom, RoomControl } from './room-control.port';
import { RoomControlRegistry } from './room-control.registry';

/** An engine that does whatever it is told. */
export const controlFake = (over: Partial<RoomControl> = {}): RoomControl => ({
  configured: true,
  remove: vi.fn(async () => undefined),
  revokeAndRemove: vi.fn(async () => undefined),
  mute: vi.fn(async () => undefined),
  setScreenShare: vi.fn(async () => undefined),
  close: vi.fn(async () => true),
  list: vi.fn(async () => []),
  ...over,
});

interface AgoraState {
  seats: readonly Seat[];
  /** What each of Agora's REST calls answers instead of doing it. */
  fails?: AgoraError;
  open?: LiveRoom[];
  inside?: Record<string, Probe>;
}

/** The Agora control over seats in memory; `steps` is what was done, in order. */
export function agoraControl({ seats, fails, open = [], inside = {} }: AgoraState) {
  const steps: unknown[][] = [];
  const rest = async (...step: unknown[]): Promise<void> => {
    if (fails) throw fails;
    steps.push(step);
  };
  const seatsFake = {
    seatOf: async (room: string, identity: string) =>
      seats.find((s) => s.room === room && s.identity === identity) ?? null,
    allowShare: async ({ uid }: Seat, allow: boolean) => void steps.push(['share', uid, allow]),
    remove: async (room: string, identity: string) => void steps.push(['removed', room, identity]),
  };
  const api = {
    configured: true,
    banUids: (room: string, uids: readonly number[], seconds: number) =>
      rest('banned', room, uids, seconds),
    closeChannel: (room: string, seconds: number) => rest('closed', room, seconds),
    inside: async (room: string): Promise<Probe> => inside[room] ?? 'someone',
  };
  const control: RoomControl = new AgoraRoomControl(seatsFake, api, { open: async () => open });
  return { control, steps };
}

/** Real registry: every room on LiveKit over `api`, unless `stored` says otherwise. */
export const roomControls = (
  api: LivekitApi,
  { stored = 'local', agora }: { stored?: RoomServer; agora?: RoomControl } = {},
): RoomControlRegistry =>
  new RoomControlRegistry(
    { currentOf: async () => stored },
    new LivekitRoomControl(api),
    agora ?? controlFake({ configured: false }),
  );

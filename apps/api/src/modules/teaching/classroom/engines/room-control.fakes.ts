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
  /** The numbers Agora does not put out, for that reason. */
  spares?: readonly number[];
  open?: LiveRoom[];
  inside?: Record<string, Probe>;
}

/** The Agora control over seats in memory; `steps` is what was done, in order. */
export function agoraControl({ seats, fails, spares, open = [], inside = {} }: AgoraState) {
  const steps: unknown[][] = [];
  const isSpared = (uid: number): boolean => spares?.includes(uid) ?? fails !== undefined;
  const seatsFake = {
    seatOf: async (room: string, identity: string) =>
      seats.find((s) => s.room === room && s.identity === identity) ?? null,
    allowShare: async ({ uid }: Seat, allow: boolean) => void steps.push(['share', uid, allow]),
    toBan: async (uid: number, screens: readonly number[]) =>
      void steps.push(['to ban', uid, screens]),
    remove: async (room: string, identities: readonly string[]) => {
      steps.push(['removed', room, ...identities]);
      return seats.filter((s) => s.room === room && identities.includes(s.identity));
    },
  };
  const api = {
    configured: true,
    banUids: async (room: string, uids: readonly number[], seconds: number) => {
      const out = uids.filter((uid) => !isSpared(uid));
      if (out.length > 0) steps.push(['banned', room, out, seconds]);
      return uids.filter(isSpared).map((uid) => ({ uid, error: fails }));
    },
    closeChannel: async (room: string, seconds: number) => {
      if (fails) throw fails;
      steps.push(['closed', room, seconds]);
    },
    inside: async (room: string): Promise<Probe> => inside[room] ?? 'someone',
  };
  const rooms = {
    open: async () => open,
    closed: async (room: string, now: Date) => void steps.push(['remembered', room, now]),
  };
  const control: RoomControl = new AgoraRoomControl(seatsFake, api, rooms);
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

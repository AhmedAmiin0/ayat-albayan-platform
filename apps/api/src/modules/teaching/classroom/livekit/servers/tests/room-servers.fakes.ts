// Test fixtures of the two LiveKit servers (not shipped; excluded from the build by *.fakes.ts).
import type { AcademySettings } from '@ab/settings';
import { vi } from 'vitest';
import type { FetchLike } from '@/common/infra/http/failure';
import { readerOf } from '@/common/settings/settings.fakes';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { twirpAnswer } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import {
  RoomServerPins,
  type RoomServerRepo,
  RoomServers,
  type RoomServerState,
  ServerPeople,
} from '@/modules/teaching/classroom/livekit/servers';

export const CLOUD = {
  url: 'wss://academy.livekit.cloud',
  apiKey: 'APIcloud',
  apiSecret: 'cloud-cloud-cloud-cloud-cloud-cloud',
};
export const NOW = new Date('2026-12-20T16:00:00.000Z');
export const ROOM = 'lesson-1';
export const CLOUD_HOST = 'academy.livekit.cloud';
export const LOCAL_HOST = 'livekit.example.test';
const JOIN = { room: ROOM, person: 'p1' };

/** room_server_state of a room nobody opened yet. */
export const stateOf = (over: Partial<RoomServerState> = {}): RoomServerState => ({
  server: null,
  used_minutes: 0,
  unheard: false,
  tried: false,
  others_waiting: false,
  just_left: false,
  quiet: true,
  ...over,
});

/** RoomServerRepo over one room: `state` as stored, changed by pin and moveToLocal. */
export function repoFake(over: Partial<RoomServerState> = {}) {
  const state = stateOf(over);
  return {
    state: vi.fn(async () => ({ ...state })),
    serverOf: vi.fn(async () => state.server),
    pin: vi.fn(async (_room: string, server: 'cloud' | 'local') => (state.server ??= server)),
    moveToLocal: vi.fn(async () => {
      state.server = 'local';
    }),
    tokenGiven: vi.fn(async () => undefined),
  };
}

/** ListParticipants: one person inside on each host named in `busy`, nobody elsewhere. */
export const peopleOn = (...busy: string[]) =>
  vi.fn<FetchLike>(async (url) =>
    twirpAnswer(200, {
      participants: busy.includes(new URL(url).host) ? [{ identity: 'teacher-1' }] : [],
    }),
  );

/** One host answers every call with this Twirp error; the other lists nobody. */
export const failingOn = (host: string, status: number, code: string) =>
  vi.fn<FetchLike>(async (url) =>
    new URL(url).host === host ? twirpAnswer(status, { code }) : twirpAnswer(200, {}),
  );

interface Parts {
  repo?: ReturnType<typeof repoFake>;
  http?: ReturnType<typeof peopleOn>;
  settings?: Partial<AcademySettings>;
  cloud?: typeof CLOUD | null;
}

export function serversOf(parts: Parts = {}) {
  const repo = parts.repo ?? repoFake();
  const asRepo = repo as unknown as RoomServerRepo;
  const pins = new RoomServerPins(parts.cloud === undefined ? CLOUD : parts.cloud, asRepo);
  const http = parts.http ?? peopleOn();
  const settings = readerOf(ClassroomSettings, parts.settings);
  const servers = new RoomServers(pins, asRepo, settings, new ServerPeople(http));
  return { repo, http, pins, servers, admit: () => servers.admit(JOIN, CONFIG) };
}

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

/** RoomServerRepo over one room: `state` as stored, changed by pin and moveToLocal. */
export function repoFake(over: Partial<RoomServerState> = {}) {
  const state: RoomServerState = {
    server: null,
    pinned_at: null,
    used_minutes: 0,
    unheard: false,
    ...over,
  };
  return {
    state: vi.fn(async () => ({ ...state })),
    serverOf: vi.fn(async () => state.server),
    pin: vi.fn(async (_room: string, server: 'cloud' | 'local') => (state.server ??= server)),
    moveToLocal: vi.fn(async () => {
      state.server = 'local';
    }),
  };
}

/** ListParticipants: one person inside on each host named in `busy`, nobody elsewhere. */
export const peopleOn = (...busy: string[]) =>
  vi.fn<FetchLike>(async (url) =>
    twirpAnswer(200, {
      participants: busy.includes(new URL(url).host) ? [{ identity: 'teacher-1' }] : [],
    }),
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
  return { repo, http, pins, admit: (now = NOW) => servers.admit(ROOM, CONFIG, now) };
}

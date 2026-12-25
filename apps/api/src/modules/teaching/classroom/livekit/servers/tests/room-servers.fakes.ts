// Test fixtures of the three room servers (not shipped; excluded from the build by *.fakes.ts).
import type { ClientEngine } from '@ab/schedule';
import type { AcademySettings } from '@ab/settings';
import { vi } from 'vitest';
import type { FetchLike } from '@/common/infra/http/failure';
import { readerOf } from '@/common/settings/settings.fakes';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import { twirpAnswer } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import {
  AgoraRooms,
  LivekitRooms,
  type LivekitServer,
  type RoomServer,
  RoomServerPins,
  type RoomServerRepo,
  RoomServers,
  type RoomServerState,
  ServerPeople,
} from '@/modules/teaching/classroom/livekit/servers';
import { agoraFake, APP_ID } from './agora-server.fakes';

export const CLOUD = {
  url: 'wss://academy.livekit.cloud',
  apiKey: 'APIcloud',
  apiSecret: 'cloud-cloud-cloud-cloud-cloud-cloud',
};
export const NOW = new Date('2026-12-20T16:00:00.000Z');
export const ROOM = 'lesson-1';

/** What room_servers keeps of a room's life on Agora. */
interface Past {
  opened_on?: RoomServer;
  agora_app_id?: string | null;
}

/** RoomServerRepo over one room: `state` as stored, changed by pin and the two moves. */
export function repoFake(over: Partial<RoomServerState> = {}, past: Past = {}) {
  const state: RoomServerState = {
    server: null,
    pinned_at: null,
    used_minutes: 0,
    unheard: false,
    ...over,
  };
  const opened_on = past.opened_on ?? state.server ?? 'local';
  const agora_app_id = past.agora_app_id === undefined ? APP_ID : past.agora_app_id;
  return {
    openingOf: vi.fn(async () => ({ opened_on, agora_app_id })),
    state: vi.fn(async () => ({ ...state })),
    serverOf: vi.fn(async () => state.server),
    pin: vi.fn(async (_room: string, server: RoomServer) => (state.server ??= server)),
    moveToLocal: vi.fn(async () => {
      state.server = 'local';
    }),
    leaveAgora: vi.fn(async (_room: string, to: LivekitServer) => {
      const stored = state.server;
      const now = stored === null || stored === 'agora' ? to : stored;
      state.server = now;
      return now;
    }),
  };
}

export const LOCAL_HOST = 'livekit.example.test';
export const CLOUD_HOST = 'academy.livekit.cloud';

/** How a server answers: people inside, nobody, a status, no answer at all, or no connection. */
export type Answer = 'people' | 'empty' | 'hang' | 'network' | number;

const CODES: Partial<Record<number, string>> = {
  401: 'unauthenticated',
  404: 'not_found',
  429: 'resource_exhausted',
  503: 'unavailable',
};
const BY_KIND: Record<Exclude<Answer, number>, () => Promise<Response>> = {
  people: async () => twirpAnswer(200, { participants: [{ identity: 'teacher-1' }] }),
  empty: async () => twirpAnswer(200, { participants: [] }),
  hang: () => new Promise<Response>(() => undefined),
  network: () => Promise.reject(new TypeError('fetch failed')),
};
const respond = (a: Answer): Promise<Response> =>
  typeof a === 'number' ? Promise.resolve(twirpAnswer(a, { code: CODES[a] ?? 'x' })) : BY_KIND[a]();

interface Answers {
  local?: Answer;
  cloud?: Answer;
  /** DeleteRoom, on either server. */
  drop?: Answer;
}

/** Each server's ListParticipants answer, and DeleteRoom's; 'empty' when not named. */
export const answering = (on: Answers) =>
  vi.fn<FetchLike>(async (url) => {
    const { host, pathname } = new URL(url);
    const list = host === CLOUD_HOST ? on.cloud : on.local;
    return respond((pathname.endsWith('/DeleteRoom') ? on.drop : list) ?? 'empty');
  });

/** The Twirp methods called, as `host method`. */
export const callsOf = (h: ReturnType<typeof answering>): string[] =>
  h.mock.calls.map(([url]) => {
    const { host, pathname } = new URL(url);
    return `${host} ${pathname.split('/').pop() ?? ''}`;
  });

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
  agora?: ReturnType<typeof agoraFake>;
}

export function serversOf(parts: Parts = {}) {
  const repo = parts.repo ?? repoFake();
  const asRepo = repo as unknown as RoomServerRepo;
  const pins = new RoomServerPins(parts.cloud === undefined ? CLOUD : parts.cloud, asRepo);
  const http = parts.http ?? peopleOn();
  const agora = parts.agora ?? agoraFake({ configured: false });
  const livekit = new LivekitRooms(pins, asRepo, new ServerPeople(http));
  const settings = readerOf(ClassroomSettings, parts.settings);
  const servers = new RoomServers(
    asRepo,
    settings,
    livekit,
    new AgoraRooms(agora.api, agora.usage, asRepo),
  );
  /** The LiveKit settings of the join, or 'agora'. */
  const admit = async (now = NOW, engines: ClientEngine[] = []) => {
    const place = await servers.admit({ room: ROOM, local: CONFIG, engines }, now);
    return place.on === 'agora' ? 'agora' : place.livekit;
  };
  return { repo, http, pins, servers, agora, admit };
}

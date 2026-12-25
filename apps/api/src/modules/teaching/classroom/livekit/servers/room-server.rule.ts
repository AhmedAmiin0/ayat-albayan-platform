import { z } from 'zod';
import type { AgoraMonth } from '@/modules/teaching/classroom/agora';
import { livekitServerSchema, probeSchema } from './room-server.schemas';
import type {
  AgoraChoice,
  LivekitServer,
  Probe,
  RoomServerState,
  ServerChoice,
} from './room-servers.types';

const HOUR_MIN = 60;
/** Long enough for someone who just got a token to connect. */
const SETTLE_MS = 2 * 60_000;

/**
 * auto stays on LiveKit Cloud only while its hours are counted and under the limit: past the free
 * plan's hours LiveKit refuses every join, so an uncounted month must not go there.
 */
const withinLimit = ({ limitHours, state }: ServerChoice): boolean =>
  !state.unheard && state.used_minutes < limitHours * HOUR_MIN;

const byHours = (choice: ServerChoice): LivekitServer => (withinLimit(choice) ? 'cloud' : 'local');

/** agora: a room Agora may not take goes where auto would put it (docs/81 §1). */
const BY_MODE: Record<ServerChoice['mode'], (choice: ServerChoice) => LivekitServer> = {
  auto: byHours,
  agora: byHours,
  cloud: () => 'cloud',
  local: () => 'local',
};

/** The LiveKit server a room opened now goes to (docs/80 §2). */
export const wantedServer = (choice: ServerChoice): LivekitServer => BY_MODE[choice.mode](choice);

/** The first joiner had time to connect, so a room that looks empty is. */
const hasSettled = ({ pinned_at }: RoomServerState, now: Date): boolean =>
  pinned_at !== null && now.getTime() - Date.parse(pinned_at) > SETTLE_MS;

/** A room on LiveKit Cloud that should now be local. */
export const mayLeaveCloud = (state: RoomServerState, want: LivekitServer, now: Date): boolean =>
  want === 'local' && hasSettled(state, now);

/** The hours alone send this room to our server because no webhook came (docs/80 §3). */
export const unheardSendsLocal = (choice: ServerChoice): boolean =>
  BY_MODE[choice.mode] === byHours && choice.state.unheard;

/**
 * A new room's server from LiveKit Cloud's answer: an answer to a call signed with its key means
 * it takes the key; a refusal or no answer means a token for it might not connect.
 */
export const CLOUD_OPENS = z.record(probeSchema, livekitServerSchema).readonly().decode({
  someone: 'cloud',
  nobody: 'cloud',
  absent: 'cloud',
  refused: 'local',
  unknown: 'local',
});

/** A Cloud room after the limit: only someone inside keeps it there; unknown moves it too. */
export const CLOUD_KEEPS = z.record(probeSchema, livekitServerSchema).readonly().decode({
  someone: 'cloud',
  nobody: 'local',
  absent: 'local',
  refused: 'local',
  unknown: 'local',
});

type Rule<T> = (from: T) => boolean;
type AgoraClient = Pick<AgoraChoice, 'configured' | 'engines'>;

const canRunAgora: Rule<AgoraClient> = ({ engines }) => engines.includes('agora');
const hasAgoraKeys: Rule<AgoraClient> = ({ configured }) => configured;
const agoraChosen: Rule<AgoraChoice> = ({ mode }) => mode === 'agora';

/** Whether a new room is a question for Agora at all: nothing is asked or read before it is. */
export const asksForAgora: Rule<AgoraChoice> = (choice) =>
  [agoraChosen, hasAgoraKeys, canRunAgora].every((holds) => holds(choice));

/** Hours nobody counts must not go there: past its free plan Agora suspends the service. */
export const agoraHasHours = (month: AgoraMonth, limitHours: number): boolean =>
  !month.unheard && month.used_minutes < limitHours * HOUR_MIN;

/** Before anything is asked about a room already on Agora: could this client even join it there? */
export const mayStayOnAgora: Rule<AgoraClient> = (client) =>
  [hasAgoraKeys, canRunAgora].every((holds) => holds(client));

/** As CLOUD_OPENS: a token is minted offline, so Agora must first take our key. */
export const AGORA_OPENS = z.record(probeSchema, z.boolean()).readonly().decode({
  someone: true,
  nobody: true,
  absent: true,
  refused: false,
  unknown: false,
});

/** A refusal is the plan or the keys: nobody can join there. No answer proves nothing. */
export const AGORA_KEEPS = z.record(probeSchema, z.boolean()).readonly().decode({
  someone: true,
  nobody: true,
  absent: true,
  refused: false,
  unknown: true,
});

const EMPTY: ReadonlySet<Probe> = new Set(['nobody', 'absent']);

/** The answers that mean nobody is there; a refusal, or no answer, says nothing about it. */
export const isEmpty = (inside: Probe): boolean => EMPTY.has(inside);

/** Nobody would be cut off, so the setting and the hours of now decide again (docs/81 §1). */
export const agoraDecidesAgain = (inside: Probe, state: RoomServerState, now: Date): boolean =>
  isEmpty(inside) && hasSettled(state, now);

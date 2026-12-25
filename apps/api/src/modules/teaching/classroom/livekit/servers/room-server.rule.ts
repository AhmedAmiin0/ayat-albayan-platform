import { z } from 'zod';
import { probeSchema, roomServerSchema } from './room-server.schemas';
import type { RoomServer, RoomServerState, ServerChoice } from './room-servers.types';

const HOUR_MIN = 60;
/** Long enough for someone who just got a token to connect. */
const SETTLE_MS = 2 * 60_000;

/**
 * auto stays on LiveKit Cloud only while its hours are counted and under the limit: past the free
 * plan's hours LiveKit refuses every join, so an uncounted month must not go there.
 */
const withinLimit = ({ limitHours, state }: ServerChoice): boolean =>
  !state.unheard && state.used_minutes < limitHours * HOUR_MIN;

const byHours = (choice: ServerChoice): RoomServer => (withinLimit(choice) ? 'cloud' : 'local');

/** agora: a room Agora may not take goes where auto would put it (docs/81 §1). */
const BY_MODE: Record<ServerChoice['mode'], (choice: ServerChoice) => RoomServer> = {
  auto: byHours,
  agora: byHours,
  cloud: () => 'cloud',
  local: () => 'local',
};

/** The server a room opened now goes to (docs/80 §2). */
export const wantedServer = (choice: ServerChoice): RoomServer => BY_MODE[choice.mode](choice);

/** A room on LiveKit Cloud that should now be local, and whose first joiner had time to connect. */
export const mayLeaveCloud = (state: RoomServerState, want: RoomServer, now: Date): boolean =>
  want === 'local' &&
  state.pinned_at !== null &&
  now.getTime() - Date.parse(state.pinned_at) > SETTLE_MS;

/** The hours alone send this room to our server because no webhook came (docs/80 §3). */
export const unheardSendsLocal = (choice: ServerChoice): boolean =>
  BY_MODE[choice.mode] === byHours && choice.state.unheard;

/**
 * A new room's server from LiveKit Cloud's answer: an answer to a call signed with its key means
 * it takes the key; a refusal or no answer means a token for it might not connect.
 */
export const CLOUD_OPENS = z.record(probeSchema, roomServerSchema).readonly().decode({
  someone: 'cloud',
  nobody: 'cloud',
  absent: 'cloud',
  refused: 'local',
  unknown: 'local',
});

/** A Cloud room after the limit: only someone inside keeps it there; unknown moves it too. */
export const CLOUD_KEEPS = z.record(probeSchema, roomServerSchema).readonly().decode({
  someone: 'cloud',
  nobody: 'local',
  absent: 'local',
  refused: 'local',
  unknown: 'local',
});

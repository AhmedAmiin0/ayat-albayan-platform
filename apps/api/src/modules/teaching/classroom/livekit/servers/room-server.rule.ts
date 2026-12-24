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

const BY_MODE: Record<ServerChoice['mode'], (choice: ServerChoice) => RoomServer> = {
  auto: (choice) => (withinLimit(choice) ? 'cloud' : 'local'),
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

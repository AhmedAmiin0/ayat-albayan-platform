import type { RoomLook, RoomServer, RoomServerState } from './room-server.schemas';
import type { ServerChoice } from './room-servers.types';

const HOUR_MIN = 60;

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

/** Is there a reason to ask LiveKit Cloud who is inside before giving another token there? */
export const mayLeaveCloud = (choice: ServerChoice): boolean =>
  choice.mode !== 'cloud' && (wantedServer(choice) === 'local' || choice.state.tried);

/** They could not get in, and no one else is on the way in or back. */
const isStuck = (state: RoomServerState): boolean =>
  state.tried && !state.others_waiting && !state.just_left;

interface OnCloud {
  want: RoomServer;
  state: RoomServerState;
}

const LEAVES: Record<RoomLook, (room: OnCloud) => boolean> = {
  people: () => false,
  refused: () => true,
  // LiveKit Cloud is down: who could not get in waits for nobody else, as nobody else gets in. When
  // only its answers are lost, closing the room left behind brings the others along.
  silent: ({ state }) => state.tried,
  empty: ({ want, state }) => isStuck(state) || (want === 'local' && state.quiet),
};

type Looks = Record<RoomServer, RoomLook>;

const WORKING: ReadonlySet<RoomLook> = new Set(['people', 'empty']);

/**
 * Does a room leave LiveKit Cloud at this join? People on two servers never meet (docs/80 §2), and
 * a move is for good, so never to our server while that one does not work.
 */
export const leavesCloud = (look: Looks, want: RoomServer, state: RoomServerState): boolean =>
  WORKING.has(look.local) && LEAVES[look.cloud]({ want, state });

/** A new room opens on LiveKit Cloud unless people are in it here, or auto finds Cloud failing. */
export const opensOnCloud = (mode: ServerChoice['mode'], look: Looks): boolean =>
  look.local !== 'people' && (mode === 'cloud' || WORKING.has(look.cloud));

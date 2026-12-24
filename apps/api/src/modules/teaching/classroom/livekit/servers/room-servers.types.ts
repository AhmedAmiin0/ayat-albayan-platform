import type { JoinRole } from '@ab/schedule';
import type { AcademySettings } from '@ab/settings';
import type { ServerGrant } from '@/modules/teaching/classroom/livekit/livekit-token';
import type { Principal } from '@/modules/teaching/classroom/moderation/moderation.repo';
import type { RoomServerState } from './room-server.schemas';

/** Who is joining which room. */
export interface Joiner {
  room: string;
  role: JoinRole;
  name: string;
  /** Tells two people of one name apart: their login or their link. */
  caller: Principal | { key: string };
  ttlSeconds?: number | undefined;
}

/** What a client connects with; the identity finds this connection among the participants. */
export interface JoinPass {
  url: string;
  token: string;
  identity: string;
}

/** Who asks for a token to which room; `person` is the same at each of their joins. */
export interface RoomJoin {
  room: string;
  person: string;
}

/** What decides a room's server. */
export interface ServerChoice {
  mode: AcademySettings['classroom_server'];
  limitHours: AcademySettings['classroom_cloud_hours'];
  state: RoomServerState;
}

export interface TwirpCall {
  /** e.g. livekit.RoomService/RemoveParticipant */
  method: string;
  body: object;
  grant: ServerGrant;
  /** The room the call is about, when the grant names none: its server answers. */
  room?: string;
}

/** One person's stay in a LiveKit Cloud room; `sid` is LiveKit's id of that connection. */
export interface CloudSession {
  sid: string;
  room: string;
  joinedAt: string;
}

export interface WebhookPost {
  /** The exact bytes LiveKit sent. */
  rawBody: Buffer | undefined;
  authorization: string | undefined;
}

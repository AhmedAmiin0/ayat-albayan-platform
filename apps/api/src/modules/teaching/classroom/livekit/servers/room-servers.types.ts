import type { z } from 'zod';
import type { AcademySettings } from '@ab/settings';
import type { ServerGrant } from '@/modules/teaching/classroom/livekit/livekit-token';
import type { probeSchema, roomServerSchema, roomServerStateSchema } from './room-server.schemas';

/** cloud: the LiveKit Cloud project; local: the academy's own server. */
export type RoomServer = z.infer<typeof roomServerSchema>;

export type RoomServerState = z.infer<typeof roomServerStateSchema>;

export type Probe = z.infer<typeof probeSchema>;

/** What decides a new room's server. */
export interface ServerChoice {
  mode: AcademySettings['classroom_server'];
  limitHours: AcademySettings['classroom_cloud_hours'];
  state: Pick<RoomServerState, 'used_minutes' | 'unheard'>;
}

export interface TwirpCall {
  /** e.g. livekit.RoomService/RemoveParticipant */
  method: string;
  body: object;
  grant: ServerGrant;
  /** The room the call is about, when the grant names none: its server answers. */
  room?: string;
  /** A shorter deadline than the usual 15 s, for a call a join waits on. */
  timeoutMs?: number;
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

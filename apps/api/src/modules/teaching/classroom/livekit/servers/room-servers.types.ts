import type { z } from 'zod';
import type { ClientEngine, RoomJoinResult } from '@ab/schedule';
import type { AcademySettings } from '@ab/settings';
import type { LivekitEnv } from '@/config/env/env';
import type { SeatRequest } from '@/modules/teaching/classroom/agora';
import type { ServerGrant } from '@/modules/teaching/classroom/livekit/livekit-token';
import type {
  livekitServerSchema,
  probeSchema,
  roomOpeningSchema,
  roomServerSchema,
  roomServerStateSchema,
} from './room-server.schemas';

/** cloud: the LiveKit Cloud project; local: the academy's own LiveKit server; agora: docs/82. */
export type RoomServer = z.infer<typeof roomServerSchema>;

export type LivekitServer = z.infer<typeof livekitServerSchema>;

export type RoomServerState = z.infer<typeof roomServerStateSchema>;

export type RoomOpening = z.infer<typeof roomOpeningSchema>;

export type Probe = z.infer<typeof probeSchema>;

/** What decides a new room's server. */
export interface ServerChoice {
  mode: AcademySettings['classroom_server'];
  limitHours: AcademySettings['classroom_cloud_hours'];
  state: Pick<RoomServerState, 'used_minutes' | 'unheard'>;
}

/** What decides whether a new room is a question for Agora (docs/82 §1). */
export interface AgoraChoice {
  mode: AcademySettings['classroom_server'];
  /** The AGORA_* keys are saved. */
  configured: boolean;
  /** What the joining client can run (x-ab-engines). */
  engines: readonly ClientEngine[];
}

/** One join, as the server picker needs it; `local` is the academy's own LiveKit server. */
export interface RoomAsk {
  room: string;
  local: LivekitEnv;
  engines: readonly ClientEngine[];
}

/** Where a join lands: the LiveKit server to mint its token for, or Agora. */
export type RoomPlace = { on: 'livekit'; livekit: LivekitEnv } | { on: 'agora' };

/** One person let into a room; `engines` is what their client can run besides LiveKit. */
export interface SeatAsk extends SeatRequest, Pick<RoomAsk, 'engines'> {}

/** The part of a join's answer that says where the room is; `agora` only when it is there. */
export type RoomSeat = Pick<RoomJoinResult, 'url' | 'token' | 'agora'>;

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

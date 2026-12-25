import type { z } from 'zod';
import type { ParticipantEvent } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import type { agoraHeadersSchema, agoraWebhookAnswerSchema } from './agora-notice.schemas';

export type NoticeKind = ParticipantEvent['kind'];

/** Who came into or left which room, or the end of the room, at Agora's own time. */
export interface AgoraNotice {
  /** Agora's id of the notice, the same when it sends it again. */
  id: string;
  kind: NoticeKind;
  room: string;
  /** A person's number or a screen's; 0 for the end of the room, which is nobody's. */
  uid: number;
  /** How long this number was inside; only a leave says it. */
  seconds: number;
  /** The later of two events of one number has the higher one, whatever order they come in. */
  seq: number;
  at: string;
}

export interface MarkedAt {
  fresh: boolean;
  now: Date;
}

export type AgoraHeaders = z.infer<typeof agoraHeadersSchema>;

export type AgoraWebhookAnswer = z.infer<typeof agoraWebhookAnswerSchema>;

/** The call as it came: the signature is of the exact bytes. */
export interface AgoraPost {
  rawBody: Buffer | undefined;
  body: unknown;
  signature: string | undefined;
}

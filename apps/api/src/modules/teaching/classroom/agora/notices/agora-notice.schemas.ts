import { agoraUidSchema } from '@ab/schedule';
import { z } from 'zod';
import type { AgoraNotice, NoticeKind } from './agora-notice.types';

const ID_MAX = 200;
const S_MS = 1000;
/** Agora's product number of the calls themselves; the same address may serve its others. */
const CALLS = 1;

const noticeSchema = z.object({
  noticeId: z.string().min(1).max(ID_MAX),
  productId: z.literal(CALLS),
});
const roomSchema = z.object({
  channelName: z.string().min(1).max(ID_MAX),
  /** When it happened, in whole Unix seconds of Agora's clock. */
  ts: z.int().positive(),
  /** Grows with every event of one number: `ts` alone cannot order two of the same second. */
  clientSeq: z.int().nonnegative().optional().catch(undefined),
});
const personSchema = roomSchema.extend({
  uid: agoraUidSchema,
  /** Only a leave has it: the seconds Agora counted. */
  duration: z.int().nonnegative().default(0),
});

interface Said {
  noticeId: string;
  payload: z.output<typeof roomSchema> & { uid?: number; duration?: number };
}

const noticeAs =
  (kind: NoticeKind) =>
  ({ noticeId, payload }: Said): AgoraNotice => {
    const { channelName: room, ts, uid = 0, duration: seconds = 0 } = payload;
    const { clientSeq: seq = ts * S_MS } = payload;
    return { id: noticeId, kind, room, uid, seconds, seq, at: new Date(ts * S_MS).toISOString() };
  };

/** A live stream's host, or anyone in a call, came in (103, 107) or left (104, 108). */
const joinedSchema = noticeSchema
  .extend({ eventType: z.literal([103, 107]), payload: personSchema })
  .transform(noticeAs('joined'));
const leftSchema = noticeSchema
  .extend({ eventType: z.literal([104, 108]), payload: personSchema })
  .transform(noticeAs('left'));
/** 102: the last person left, and Agora let the room go. */
const finishedSchema = noticeSchema
  .extend({ eventType: z.literal(102), payload: roomSchema })
  .transform(noticeAs('finished'));

const usedSchema = z.union([joinedSchema, leftSchema, finishedSchema]);

/** A notification the classroom uses, else null: every other one is only acknowledged. */
export const noticeOf = (body: unknown): AgoraNotice | null =>
  usedSchema.safeParse(body).data ?? null;

/** Absent is not a 400: a call without a signature is answered 401, like one with a wrong one. */
export const agoraHeadersSchema = z.object({ 'agora-signature-v2': z.string().optional() });

/** Agora wants JSON back, and sends the notice again without it. */
export const agoraWebhookAnswerSchema = z.object({ received: z.literal(true) });

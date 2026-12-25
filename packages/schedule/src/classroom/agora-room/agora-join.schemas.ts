import { z } from 'zod';

const MAX_UID = 0x7fff_ffff;

/** 31 bits: Agora reads 0 as «choose one for me», and the seats table keeps a signed integer. */
export const agoraUidSchema = z.number().int().min(1).max(MAX_UID);

/**
 * What a join adds when its room is on Agora (docs/82 §2). `pass` is our own signed proof of the
 * seat: it opens the seat routes and the lesson book pages, where the LiveKit token does.
 */
export const agoraJoinSchema = z.object({
  app_id: z.string(),
  uid: agoraUidSchema,
  /** `<role>-<12 hex>`, as on LiveKit: moderation, presence and the boards key on it. */
  identity: z.string(),
  pass: z.string(),
});
export type AgoraJoin = z.infer<typeof agoraJoinSchema>;

import { z } from 'zod';
import { joinRoleSchema } from '../room-state';
import { agoraUidSchema } from './agora-join.schemas';

const PASS_MAX = 2000;

/** Any text: one we did not sign is answered 401 pass_invalid by the api. */
export const agoraPassSchema = z.object({ pass: z.string().max(PASS_MAX) });
export type AgoraPass = z.infer<typeof agoraPassSchema>;

/** What a seat's second client publishes: a shared screen, or the whiteboard as video. */
export const AGORA_SCREEN_KINDS = ['screen', 'board'] as const;
export const agoraScreenKindSchema = z.enum(AGORA_SCREEN_KINDS);
export type AgoraScreenKind = z.infer<typeof agoraScreenKindSchema>;

export const agoraScreenRequestSchema = agoraPassSchema.extend({ kind: agoraScreenKindSchema });
export type AgoraScreenRequest = z.infer<typeof agoraScreenRequestSchema>;

/** One seat of the room, by the uid Agora vouches for (its data and media name no one). */
export const agoraPersonSchema = z.object({
  uid: agoraUidSchema,
  /** The seat's second client, for its screen or board; a stopped share gives it a new one. */
  screen_uid: agoraUidSchema,
  identity: z.string(),
  name: z.string(),
  role: joinRoleSchema,
  /** May share a screen now: by their role, or by a staff grant. */
  share_allowed: z.boolean(),
  /** What `screen_uid` last asked to publish; null = it never asked. */
  screen_kind: agoraScreenKindSchema.nullable(),
});
export type AgoraPerson = z.infer<typeof agoraPersonSchema>;

/** The seats admitted to the room, whether connected now or not; removed people are left out. */
export const agoraPeopleSchema = z.object({ people: z.array(agoraPersonSchema) });
export type AgoraPeople = z.infer<typeof agoraPeopleSchema>;

export const agoraTokenSchema = z.object({ token: z.string() });
export type AgoraToken = z.infer<typeof agoraTokenSchema>;

export const agoraScreenGrantSchema = agoraTokenSchema.extend({ uid: agoraUidSchema });
export type AgoraScreenGrant = z.infer<typeof agoraScreenGrantSchema>;

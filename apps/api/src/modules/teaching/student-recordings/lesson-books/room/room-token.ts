import { z } from 'zod';
import type { LivekitEnv } from '@/config/env/env';
import { signedClaims } from '@/modules/teaching/classroom';
import type { InRoom } from './room.types';

/** The clock skew a join token's nbf may have against ours. */
const SKEW_S = 10;

const joinClaims = z.object({
  iss: z.string(),
  sub: z.string().min(1),
  nbf: z.number().optional(),
  video: z.object({ room: z.string().min(1) }),
});

/**
 * The LiveKit room and identity a join token was minted for (livekit-token.ts mintToken: HS256
 * with our API secret, iss = our API key); null for any other token. A room participant proves
 * which lesson it is in with it, without a login (the family's browser link). Its exp is not
 * read: a family's token lives 15 minutes (LiveKit refreshes it inside the room, never in the
 * page), so the gate bounds it by the room's join window and the participant instead.
 */
export function joinOfToken(
  cfg: Pick<LivekitEnv, 'apiKey' | 'apiSecret'>,
  token: string,
  now: Date,
): InRoom | null {
  const parsed = joinClaims.safeParse(signedClaims(token, cfg.apiSecret));
  const nowS = Math.floor(now.getTime() / 1000);
  const valid =
    parsed.success && parsed.data.iss === cfg.apiKey && (parsed.data.nbf ?? 0) - SKEW_S <= nowS;
  return valid ? { room: parsed.data.video.room, identity: parsed.data.sub } : null;
}

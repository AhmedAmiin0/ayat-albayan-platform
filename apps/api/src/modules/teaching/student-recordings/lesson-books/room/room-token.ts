import { z } from 'zod';
import type { LivekitEnv } from '@/config/env/env';
import { signedClaims } from '@/modules/teaching/classroom';

/** The clock skew a join token's nbf and exp may have against ours. */
const SKEW_S = 10;

const joinClaims = z.object({
  iss: z.string(),
  nbf: z.number().optional(),
  exp: z.number(),
  video: z.object({ room: z.string().min(1) }),
});

const fresh = (c: z.infer<typeof joinClaims>, nowS: number): boolean =>
  (c.nbf ?? 0) - SKEW_S <= nowS && c.exp + SKEW_S > nowS;

/**
 * The LiveKit room a join token was minted for (livekit-token.ts mintToken: HS256 with our API
 * secret, iss = our API key), while it is valid; null for any other token. A room participant
 * proves which lesson it is in with it, without a login (the family's browser link).
 */
export function roomOfToken(
  cfg: Pick<LivekitEnv, 'apiKey' | 'apiSecret'>,
  token: string,
  now: Date,
): string | null {
  const parsed = joinClaims.safeParse(signedClaims(token, cfg.apiSecret));
  const nowS = Math.floor(now.getTime() / 1000);
  const valid = parsed.success && parsed.data.iss === cfg.apiKey && fresh(parsed.data, nowS);
  return valid ? parsed.data.video.room : null;
}

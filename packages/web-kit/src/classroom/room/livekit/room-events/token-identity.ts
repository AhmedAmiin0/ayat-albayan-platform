import { roomEventReportSchema } from '@ab/schedule';
import { z } from 'zod';

const claimsSchema = z.object({ sub: roomEventReportSchema.shape.identity.unwrap() });
const decodeJson: (text: string) => unknown = JSON.parse;

const base64url = (part: string): string => atob(part.replace(/-/g, '+').replace(/_/g, '/'));

/** The LiveKit identity (`sub`) in a room token; null when the token cannot be read. */
export function tokenIdentity(token: string): string | null {
  try {
    const claims = claimsSchema.safeParse(decodeJson(base64url(token.split('.')[1] ?? '')));
    return claims.success ? claims.data.sub : null;
  } catch {
    return null;
  }
}

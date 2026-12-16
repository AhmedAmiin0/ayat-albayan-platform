import type { AuthUser } from '@/common/auth/verify-token';

/** The request parts that may name a chat: `:phone` and a forward's `targets`. */
export interface RefInput {
  params: unknown;
  body: unknown;
}

/** The HTTP request as the ref interceptor reads and rewrites it (before the zod pipes). */
export interface RefRequest extends RefInput {
  user?: AuthUser;
}

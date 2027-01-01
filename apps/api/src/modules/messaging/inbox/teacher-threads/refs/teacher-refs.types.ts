import type { ThreadKeys } from '@/common/infra/crypto/thread-ref';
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

/** Where a string stands in the answer. */
export interface MaskAt {
  key: string;
  /** Inside messages.interactive_payload: what the family or WhatsApp put into a message. */
  inPayload: boolean;
  /** Inside what a sent template was filled with, or what WhatsApp draws around it. */
  inTemplate: boolean;
  keys: ThreadKeys;
}

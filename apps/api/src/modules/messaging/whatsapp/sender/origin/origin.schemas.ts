import { z } from 'zod';

/** What wrote a row (messages.origin_kind, migration 20261231000200). */
const ORIGIN_KINDS = ['broadcast', 'automation', 'answer', 'api'] as const;
export const originKindSchema = z.enum(ORIGIN_KINDS);
export type OriginKind = z.infer<typeof originKindSchema>;

/** Origins whose rows are marketing: asked against the stop list again right before they go. */
export const marketingOriginSchema = z.enum(['broadcast', 'automation']);

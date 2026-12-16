import { z } from 'zod';

const TOKEN_KINDS = ['app', 'number', 'integration'] as const;
/** Whose token the expiry job checks; it also says where the admin renews it. */
export const tokenKindSchema = z.enum(TOKEN_KINDS);
export type TokenKind = z.infer<typeof tokenKindSchema>;

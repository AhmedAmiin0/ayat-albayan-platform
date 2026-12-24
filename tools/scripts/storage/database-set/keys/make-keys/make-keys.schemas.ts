import { z } from 'zod';

const publicHalf = {
  kty: z.literal('EC'),
  crv: z.literal('P-256'),
  x: z.string().min(1),
  y: z.string().min(1),
  kid: z.uuid(),
  use: z.literal('sig'),
  alg: z.literal('ES256'),
  ext: z.literal(true),
};
const checkingKey = z.strictObject({ ...publicHalf, key_ops: z.tuple([z.literal('verify')]) });
const signingKey = z.strictObject({
  ...publicHalf,
  key_ops: z.tuple([z.literal('sign'), z.literal('verify')]),
  d: z.string().min(1),
});
const sharedKey = z.strictObject({
  kty: z.literal('oct'),
  k: z.string().min(1),
  alg: z.literal('HS256'),
});

/** What sign-in alone gets: the private half and the shared secret. */
export const signingListSchema = z.tuple([signingKey, sharedKey]);
/** What the other parts check with. Strict: a private half in it is an error. */
export const checkingListSchema = z.strictObject({ keys: z.tuple([checkingKey, sharedKey]) });
/** The two halves of a pair as node:crypto writes them. */
export const pairSchema = z.object({
  x: z.string().min(1),
  y: z.string().min(1),
  d: z.string().min(1),
});

export const tokenSchema = z.strictObject({
  role: z.enum(['anon', 'service_role']),
  iss: z.string(),
  iat: z.int(),
  exp: z.int(),
});

export const statusSchema = z.strictObject({
  API_URL: z.url(),
  ANON_KEY: z.string().min(1),
  JWT_SECRET: z.string().min(1),
  SERVICE_ROLE_KEY: z.string().min(1),
  DB_URL: z.url(),
});

export type SetStatus = z.infer<typeof statusSchema>;
export type TokenRole = z.infer<typeof tokenSchema>['role'];

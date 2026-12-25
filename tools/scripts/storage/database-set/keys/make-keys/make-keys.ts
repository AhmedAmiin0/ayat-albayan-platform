import { generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import { pairSchema } from './make-keys.schemas.ts';
import type { SetAddress, SetKeys } from './make-keys.types.ts';
import { pairToken, sharedToken } from './tokens.ts';

// Hex only: `$`, `#`, `/` or a quote breaks an env file or a database address.
const hex = (length: number): string => randomBytes(length / 2).toString('hex');

function keyLists(secret: string) {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const { x, y, d } = pairSchema.parse(privateKey.export({ format: 'jwk' }));
  const kid = randomUUID();
  const half = { kty: 'EC', crv: 'P-256', x, y, kid, use: 'sig', alg: 'ES256' };
  const shared = { kty: 'oct', k: Buffer.from(secret).toString('base64url'), alg: 'HS256' };
  const signing = [{ ...half, key_ops: ['sign', 'verify'], ext: true, d }, shared];
  const checking = { keys: [{ ...half, key_ops: ['verify'], ext: true }, shared] };
  return {
    lists: { JWT_KEYS: quoted(signing), JWT_JWKS: quoted(checking) },
    parts: [d, shared.k],
    tokens: {
      ANON_KEY_ASYMMETRIC: pairToken('anon', kid, privateKey),
      SERVICE_ROLE_KEY_ASYMMETRIC: pairToken('service_role', kid, privateKey),
    },
  };
}
const quoted = (list: unknown): string => `'${JSON.stringify(list)}'`;

const passwords = () => ({
  SET_PASSWORD_ADMIN: hex(48),
  SET_PASSWORD_POSTGRES: hex(48),
  SET_PASSWORD_DUMP: hex(48),
  SET_PASSWORD_COUNTS: hex(48),
  SET_PASSWORD_COPY: hex(48),
  SET_PASSWORD_AUTH: hex(48),
  SET_PASSWORD_REST: hex(48),
  SET_PASSWORD_STORAGE: hex(48),
});

// What a caller shows: no token, only a word that the gateway knows (gateway/keys.lua).
const newKind = () => ({
  SUPABASE_PUBLISHABLE_KEY: `sb_publishable_${hex(32)}`,
  SUPABASE_SECRET_KEY: `sb_secret_${hex(64)}`,
});

/** Every password and key of one set, new on each call. */
export function makeKeys({ api, database, inside }: SetAddress): SetKeys {
  const users = passwords();
  const secret = hex(64);
  const signed = {
    JWT_SECRET: secret,
    ANON_KEY: sharedToken('anon', secret),
    SERVICE_ROLE_KEY: sharedToken('service_role', secret),
  };
  // The live part cuts its database key at 16 characters.
  const live = { SECRET_KEY_BASE: hex(96), DB_ENC_KEY: hex(16), RELEASE_COOKIE: hex(48) };
  const { lists, parts, tokens } = keyLists(secret);
  const shown = newKind();
  const DB_URL = `postgresql://postgres:${users.SET_PASSWORD_POSTGRES}@127.0.0.1:${database}/postgres`;
  const hidden = { ...users, ...signed, ...live, ...shown, ...tokens };
  const status = { API_URL: api, ...signed, DB_URL };
  return {
    env: { API_URL: api, SET_ISSUER: `${api}/auth/v1`, ...hidden, ...lists },
    status,
    newStatus: {
      ...status,
      ANON_KEY: shown.SUPABASE_PUBLISHABLE_KEY,
      SERVICE_ROLE_KEY: shown.SUPABASE_SECRET_KEY,
      SUPABASE_SECRET_KEY: shown.SUPABASE_SECRET_KEY,
      SUPABASE_ROWS_URL: inside,
    },
    secrets: [...Object.values(hidden), ...Object.values(lists), ...parts, DB_URL],
  };
}

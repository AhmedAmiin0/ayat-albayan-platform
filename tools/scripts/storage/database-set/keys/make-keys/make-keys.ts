import { createHmac, generateKeyPairSync, randomBytes, randomUUID } from 'node:crypto';
import type { TokenRole } from './make-keys.schemas.ts';
import { pairSchema } from './make-keys.schemas.ts';
import type { SetAddress, SetKeys } from './make-keys.types.ts';

const FIVE_YEARS = 5 * 365 * 86_400;

// Hex only: `$`, `#`, `/` or a quote breaks an env file or a database address.
const hex = (length: number): string => randomBytes(length / 2).toString('hex');
const encoded = (value: unknown): string =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

function token(role: TokenRole, secret: string): string {
  const iat = Math.floor(Date.now() / 1000);
  const claims = { role, iss: 'supabase', iat, exp: iat + FIVE_YEARS };
  const body = `${encoded({ alg: 'HS256', typ: 'JWT' })}.${encoded(claims)}`;
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
}

function keyLists(secret: string) {
  const { privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const { x, y, d } = pairSchema.parse(privateKey.export({ format: 'jwk' }));
  const half = { kty: 'EC', crv: 'P-256', x, y, kid: randomUUID(), use: 'sig', alg: 'ES256' };
  const shared = { kty: 'oct', k: Buffer.from(secret).toString('base64url'), alg: 'HS256' };
  const signing = [{ ...half, key_ops: ['sign', 'verify'], ext: true, d }, shared];
  const checking = { keys: [{ ...half, key_ops: ['verify'], ext: true }, shared] };
  return {
    lists: { JWT_KEYS: quoted(signing), JWT_JWKS: quoted(checking) },
    parts: [d, shared.k],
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

/** Every password and key of one set, new on each call. */
export function makeKeys({ api, database }: SetAddress): SetKeys {
  const users = passwords();
  const secret = hex(64);
  const signed = {
    JWT_SECRET: secret,
    ANON_KEY: token('anon', secret),
    SERVICE_ROLE_KEY: token('service_role', secret),
  };
  // The live part cuts its database key at 16 characters.
  const live = { SECRET_KEY_BASE: hex(96), DB_ENC_KEY: hex(16), RELEASE_COOKIE: hex(48) };
  const { lists, parts } = keyLists(secret);
  const DB_URL = `postgresql://postgres:${users.SET_PASSWORD_POSTGRES}@127.0.0.1:${database}/postgres`;
  const hidden = { ...users, ...signed, ...live };
  return {
    env: { API_URL: api, SET_ISSUER: `${api}/auth/v1`, ...hidden, ...lists },
    status: { API_URL: api, ...signed, DB_URL },
    secrets: [...Object.values(hidden), ...Object.values(lists), ...parts, DB_URL],
  };
}

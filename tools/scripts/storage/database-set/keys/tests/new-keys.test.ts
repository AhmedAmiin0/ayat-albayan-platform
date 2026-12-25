// The new kind of keys: what a caller shows, and the two tokens that the gateway puts in its place.
import assert from 'node:assert/strict';
import { createPublicKey, verify } from 'node:crypto';
import { test } from 'node:test';
import { compose } from '../../testing/set.ts';
import { makeKeys } from '../index.ts';
import { checkingListSchema, tokenSchema } from '../make-keys/index.ts';

const INSIDE = 'http://10.254.54.10:8000';
const { env, status, newStatus, secrets } = makeKeys({
  api: 'http://127.0.0.1:54321',
  database: 54322,
  inside: INSIDE,
});
const [pair] = checkingListSchema.parse(JSON.parse((env.JWT_JWKS ?? '').slice(1, -1))).keys;

const decode = (part: string | undefined): unknown =>
  JSON.parse(Buffer.from(part ?? '', 'base64url').toString());
const opens = (token: string): boolean => {
  const [head = '', body = '', sign = ''] = token.split('.');
  const key = createPublicKey({ key: pair, format: 'jwk' });
  return verify(
    'sha256',
    Buffer.from(`${head}.${body}`),
    { key, dsaEncoding: 'ieee-p1363' },
    Buffer.from(sign, 'base64url'),
  );
};

test('what a caller shows is no token: it says its kind and holds nothing to read', () => {
  assert.match(env.SUPABASE_PUBLISHABLE_KEY ?? '', /^sb_publishable_[0-9a-f]{32}$/);
  assert.match(env.SUPABASE_SECRET_KEY ?? '', /^sb_secret_[0-9a-f]{64}$/);
});

for (const [name, role] of [
  ['ANON_KEY_ASYMMETRIC', 'anon'],
  ['SERVICE_ROLE_KEY_ASYMMETRIC', 'service_role'],
] as const)
  test(`${name} opens with the published half alone and carries the role ${role}`, () => {
    const token = env[name] ?? '';
    const [head = '', body = ''] = token.split('.');
    assert.deepEqual(decode(head), { alg: 'ES256', typ: 'JWT', kid: pair.kid });
    const claims = tokenSchema.parse(decode(body));
    assert.deepEqual([claims.role, claims.iss], [role, 'supabase']);
    assert.ok(claims.exp > Date.now() / 1000 + 86_400);
    assert.ok(opens(token));
    assert.ok(!opens(`${head}.${body}.${'A'.repeat(86)}`));
  });

test('the second status names no token of the old kind, and the rows at the address inside', () => {
  assert.deepEqual(newStatus, {
    ...status,
    ANON_KEY: env.SUPABASE_PUBLISHABLE_KEY,
    SERVICE_ROLE_KEY: env.SUPABASE_SECRET_KEY,
    SUPABASE_SECRET_KEY: env.SUPABASE_SECRET_KEY,
    SUPABASE_ROWS_URL: INSIDE,
  });
});

test('no log may show one of the four', () => {
  for (const name of [
    'SUPABASE_PUBLISHABLE_KEY',
    'SUPABASE_SECRET_KEY',
    'ANON_KEY_ASYMMETRIC',
    'SERVICE_ROLE_KEY_ASYMMETRIC',
  ])
    assert.ok(secrets.includes(env[name] ?? 'missing'), name);
});

test('the gateway alone gets the four: keys.lua reads each under its own name', () => {
  const four = /SUPABASE_(PUBLISHABLE|SECRET)_KEY|_ASYMMETRIC/;
  const holders = Object.entries(compose.services).flatMap(([part, { environment }]) =>
    Object.entries(environment)
      .filter(([, value]) => four.test(value))
      .map(([name, value]) => `${part} ${name}=${value}`),
  );
  assert.deepEqual(holders, [
    'gateway SUPABASE_PUBLISHABLE_KEY=${SUPABASE_PUBLISHABLE_KEY:?}',
    'gateway SUPABASE_SECRET_KEY=${SUPABASE_SECRET_KEY:?}',
    'gateway ANON_KEY_ASYMMETRIC=${ANON_KEY_ASYMMETRIC:?}',
    'gateway SERVICE_ROLE_KEY_ASYMMETRIC=${SERVICE_ROLE_KEY_ASYMMETRIC:?}',
  ]);
});

import assert from 'node:assert/strict';
import { createHmac, createPrivateKey, createPublicKey } from 'node:crypto';
import { test } from 'node:test';
import { compose } from '../../testing/set.ts';
import { makeKeys } from '../index.ts';
import { checkingListSchema, signingListSchema, tokenSchema } from '../make-keys/index.ts';

const ADDRESS = {
  api: 'http://127.0.0.1:54321',
  database: 54322,
  inside: 'http://10.254.54.10:8000',
};
const { env, status } = makeKeys(ADDRESS);

const decode = (part: string | undefined): unknown =>
  JSON.parse(Buffer.from(part ?? '', 'base64url').toString());
const signOf = (token: string, secret: string): string =>
  createHmac('sha256', secret)
    .update(token.slice(0, token.lastIndexOf('.')))
    .digest('base64url');
const listOf = (text: string): unknown => JSON.parse(text.replace(/^'|'$/g, ''));

test('two runs share no value but the addresses', () => {
  const other = makeKeys(ADDRESS).env;
  const same = Object.keys(env).filter((name) => env[name] === other[name]);
  assert.deepEqual(same.sort(), ['API_URL', 'SET_ISSUER']);
  const own = Object.values(env);
  assert.equal(new Set(own).size, own.length);
});

test('it makes every value that the compose file asks for, and none that nobody reads', () => {
  const asked = Object.values(compose.services)
    .flatMap(({ environment }) => Object.values(environment))
    .flatMap((value) => [...value.matchAll(/\$\{([A-Z_]+):\?\}/g)].map(([, name = '']) => name));
  assert.deepEqual(Object.keys(env).sort(), [...new Set(asked)].sort());
});

for (const role of ['anon', 'service_role'] as const)
  test(`the key of ${role} opens with the shared secret and ends in the future`, () => {
    const token = { anon: status.ANON_KEY, service_role: status.SERVICE_ROLE_KEY }[role];
    const [head, body, sign] = token.split('.');
    assert.deepEqual(decode(head), { alg: 'HS256', typ: 'JWT' });
    assert.equal(sign, signOf(token, status.JWT_SECRET));
    const claims = tokenSchema.parse(decode(body));
    assert.deepEqual([claims.role, claims.iss], [role, 'supabase']);
    assert.ok(claims.exp > Date.now() / 1000 + 86_400);
  });

test('the checking list never holds the private half; only sign-in names the signing list', () => {
  const [checking, shared] = checkingListSchema.parse(listOf(env.JWT_JWKS ?? '')).keys;
  assert.ok(!('d' in checking));
  assert.ok(!(env.JWT_JWKS ?? '').includes('"d"'));
  const [signing] = signingListSchema.parse(listOf(env.JWT_KEYS ?? ''));
  assert.ok(signing.d.length > 0);
  assert.deepEqual(shared, {
    kty: 'oct',
    k: Buffer.from(status.JWT_SECRET).toString('base64url'),
    alg: 'HS256',
  });
  const holders = Object.entries(compose.services).filter(([, { environment }]) =>
    Object.values(environment).some((value) => value.includes('JWT_KEYS')),
  );
  assert.deepEqual(
    holders.map(([name]) => name),
    ['auth'],
  );
});

test('the two lists are the two halves of one ES256 pair', () => {
  const [checking] = checkingListSchema.parse(listOf(env.JWT_JWKS ?? '')).keys;
  const [signing] = signingListSchema.parse(listOf(env.JWT_KEYS ?? ''));
  assert.deepEqual([checking.alg, checking.kid], ['ES256', signing.kid]);
  const derived = createPublicKey(createPrivateKey({ key: signing, format: 'jwk' }));
  assert.deepEqual(
    derived.export({ format: 'jwk' }),
    createPublicKey({ key: checking, format: 'jwk' }).export({ format: 'jwk' }),
  );
});

test('the issuer is the address of the status + /auth/v1', () => {
  assert.equal(status.API_URL, ADDRESS.api);
  assert.equal(env.SET_ISSUER, `${status.API_URL}/auth/v1`);
});

test('the database address is this machine, as postgres', () => {
  const { hostname, port, username, password } = new URL(status.DB_URL);
  assert.deepEqual([hostname, port, username], ['127.0.0.1', '54322', 'postgres']);
  assert.equal(password, env.SET_PASSWORD_POSTGRES);
});

test('the lengths that the live part needs, and nothing an env file or an address breaks on', () => {
  assert.equal(env.DB_ENC_KEY?.length, 16);
  assert.ok((env.SECRET_KEY_BASE?.length ?? 0) >= 64);
  const made = Object.entries(env).filter(([name]) => /PASSWORD|SECRET|ENC|COOKIE/.test(name));
  assert.deepEqual(
    made.filter(([, value]) => !/^(sb_secret_)?[0-9a-f]{16,}$/.test(value)),
    [],
  );
  assert.ok(Object.values(env).every((value) => !/[$#\s\\]/.test(value)));
});

import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { tokenVerifierOf } from '@/common/auth/verify-token';
import { supabaseSchema } from '@/config/env/env.supabase';
import {
  es256Pair,
  keysOf,
  OTHER,
  OWN,
  OWN_URL,
  serveKeys,
  SHARED_SECRET,
  sharedSigner,
  sign,
} from './token.test-util';

// Installed phones and open tabs hold tokens in the shape the sign-in hook writes: without
// AUTH_ISSUERS each must read this user.

const CLAIMS = {
  sub: 'u1',
  email: 'a@example.test',
  session_id: 's-1',
  user_role: 'teacher',
  aud: 'authenticated',
  iss: OWN,
};
const USER = { id: 'u1', email: 'a@example.test', role: 'teacher', sessionId: 's-1' };

const verify = (token: string) =>
  tokenVerifierOf(
    supabaseSchema.parse({
      SUPABASE_URL: OWN_URL,
      SUPABASE_JWT_SECRET: SHARED_SECRET,
      SUPABASE_SERVICE_ROLE_KEY: 'k',
      SUPABASE_ANON_KEY: 'anon',
    }),
  )(token);

let pair: Awaited<ReturnType<typeof es256Pair>>;
beforeAll(async () => {
  pair = await es256Pair();
});
afterEach(() => vi.unstubAllGlobals());

const signers = () => [sharedSigner, pair.signer];

describe("an installed app's token", () => {
  it('reads the same user, signed with HS256 or ES256', async () => {
    serveKeys({ [keysOf(OWN)]: pair.jwk });
    const tokens = await Promise.all(signers().map((s) => sign(CLAIMS, s)));
    await expect(Promise.all(tokens.map(verify))).resolves.toEqual([USER, USER]);
  });

  it.each([
    ['an ended token', { exp: 1 }, /"exp"/],
    ['a foreign audience', { aud: 'anon' }, /"aud"/],
    ['a foreign issuer', { iss: OTHER }, /issuer/],
    ['no subject', { sub: undefined }, /sub/],
    ['an empty subject', { sub: '' }, /sub/],
  ])('refuses %s', async (_case, wrong, reason) => {
    serveKeys({ [keysOf(OWN)]: pair.jwk });
    const tokens = await Promise.all(signers().map((s) => sign({ ...CLAIMS, ...wrong }, s)));
    await Promise.all(tokens.map((t) => expect(verify(t)).rejects.toThrow(reason)));
  });

  it('claims that are absent or of another type read as null', async () => {
    const odd = await sign(
      { iss: OWN, email: 5, session_id: {}, user_role: 'superuser' },
      sharedSigner,
    );
    const bare = await sign({ iss: OWN }, sharedSigner);
    const nobody = { id: 'u1', email: null, role: null, sessionId: null };
    await expect(verify(odd)).resolves.toEqual(nobody);
    await expect(verify(bare)).resolves.toEqual(nobody);
  });
});

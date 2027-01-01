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

const verifierOf = (more: Record<string, string> = {}) =>
  tokenVerifierOf(
    supabaseSchema.parse({
      SUPABASE_URL: OWN_URL,
      SUPABASE_SERVICE_ROLE_KEY: 'k',
      SUPABASE_JWT_SECRET: SHARED_SECRET,
      ...more,
    }),
  );

let own: Awaited<ReturnType<typeof es256Pair>>;
let other: typeof own;
beforeAll(async () => {
  [own, other] = await Promise.all([es256Pair(), es256Pair()]);
});
afterEach(() => vi.unstubAllGlobals());

const serveBoth = () => serveKeys({ [keysOf(OWN)]: own.jwk, [keysOf(OTHER)]: other.jwk });

describe('two issuers', () => {
  it('accepts a token of each with its own keys', async () => {
    serveBoth();
    const verify = verifierOf({ AUTH_ISSUERS: OTHER });
    const [first, second] = await Promise.all([
      sign({ iss: OWN, sub: 'a' }, own.signer),
      sign({ iss: OTHER, sub: 'b', user_role: 'teacher' }, other.signer),
    ]);
    await expect(verify(first)).resolves.toMatchObject({ id: 'a' });
    await expect(verify(second)).resolves.toMatchObject({ id: 'b', role: 'teacher' });
  });

  it('refuses a token signed with the keys of the other one, both ways round', async () => {
    serveBoth();
    const verify = verifierOf({ AUTH_ISSUERS: OTHER });
    const crossed = await Promise.all([
      sign({ iss: OTHER }, own.signer),
      sign({ iss: OWN }, other.signer),
    ]);
    await expect(verify(crossed[0])).rejects.toThrow(/signature/);
    await expect(verify(crossed[1])).rejects.toThrow(/signature/);
  });

  it('a second issuer cannot use the shared secret', async () => {
    const asked = serveBoth();
    const verify = verifierOf({ AUTH_ISSUERS: OTHER });
    await expect(verify(await sign({ iss: OTHER }, sharedSigner))).rejects.toThrow(/"alg"/);
    await expect(verify(await sign({ iss: OWN }, sharedSigner))).resolves.toMatchObject({
      id: 'u1',
    });
    expect(asked).toEqual([]);
  });

  it('holds a second issuer to the audience and the end of its token', async () => {
    serveBoth();
    const verify = verifierOf({ AUTH_ISSUERS: OTHER });
    const foreign = await sign({ iss: OTHER, aud: 'anon' }, other.signer);
    const old = await sign({ iss: OTHER, exp: 1 }, other.signer);
    await expect(verify(foreign)).rejects.toThrow(/"aud"/);
    await expect(verify(old)).rejects.toThrow(/"exp"/);
  });
});

describe('the list of issuers', () => {
  it('refuses an issuer that is not listed and fetches no key list for it', async () => {
    const asked = serveBoth();
    const token = await sign({ iss: OTHER }, other.signer);
    await expect(verifierOf()(token)).rejects.toThrow(/issuer/);
    await expect(verifierOf()(await sign({}, other.signer))).rejects.toThrow(/issuer/);
    expect(asked).toEqual([]);
  });

  it('an entry for the own issuer moves only its key list', async () => {
    const moved = 'https://keys.test/own.json';
    const asked = serveKeys({ [moved]: own.jwk });
    const verify = verifierOf({ AUTH_ISSUERS: `${OWN}|${moved}` });
    await expect(verify(await sign({ iss: OWN }, own.signer))).resolves.toMatchObject({ id: 'u1' });
    await expect(verify(await sign({ iss: OWN }, sharedSigner))).resolves.toMatchObject({
      id: 'u1',
    });
    expect(asked).toEqual([moved]);
  });

  it("nothing set: one issuer, today's key address", async () => {
    const asked = serveBoth();
    const token = await sign({ iss: OWN }, own.signer);
    await expect(verifierOf()(token)).resolves.toMatchObject({ id: 'u1' });
    expect(asked).toEqual([`${OWN_URL}/auth/v1/.well-known/jwks.json`]);
  });
});

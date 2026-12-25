import { Test } from '@nestjs/testing';
import { afterEach, expect, it, vi } from 'vitest';
import { TOKEN_VERIFIER, type TokenVerifier } from '@/common/auth/auth.guard';
import { AuthModule } from '@/common/auth/auth.module';
import { DbModule } from '@/common/db/db.module';
import { es256Pair, keysOf, OTHER, OWN_URL, serveKeys, sign } from './token.test-util';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const appVerifier = async (): Promise<TokenVerifier> => {
  const app = await Test.createTestingModule({ imports: [DbModule, AuthModule] }).compile();
  return app.get<TokenVerifier>(TOKEN_VERIFIER);
};

it('the app reads AUTH_ISSUERS: a further issuer is refused until it is listed', async () => {
  vi.stubEnv('SUPABASE_URL', OWN_URL);
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'k');
  const { jwk, signer } = await es256Pair();
  serveKeys({ [keysOf(OTHER)]: jwk });
  const token = await sign({ iss: OTHER }, signer);
  const before = await appVerifier();
  await expect(before(token)).rejects.toThrow(/issuer/);
  vi.stubEnv('AUTH_ISSUERS', OTHER);
  const listed = await appVerifier();
  await expect(listed(token)).resolves.toMatchObject({ id: 'u1' });
});

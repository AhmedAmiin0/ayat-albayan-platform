import type { FactoryProvider } from '@nestjs/common';
import { MODULE_METADATA } from '@nestjs/common/constants';
import { afterEach, expect, it, vi } from 'vitest';
import { SIGN_IN_CONFIG } from './sign-in.ports';
import { SignInModule } from './sign-in.module';

afterEach(() => vi.unstubAllEnvs());

const config = (): unknown => {
  const all = Reflect.getMetadata(MODULE_METADATA.PROVIDERS, SignInModule) as FactoryProvider[];
  return all.find(({ provide }) => provide === SIGN_IN_CONFIG)?.useFactory();
};

it('checks a password at the address for rows with the new key, once both are set', () => {
  vi.stubEnv('SUPABASE_URL', 'https://db.test');
  vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'k');
  expect(config()).toMatchObject({ supabaseUrl: 'https://db.test', signInKey: 'k' });
  vi.stubEnv('SUPABASE_ROWS_URL', 'http://db:8000');
  vi.stubEnv('SUPABASE_SECRET_KEY', 'sb_secret_test');
  expect(config()).toMatchObject({ supabaseUrl: 'http://db:8000', signInKey: 'sb_secret_test' });
});

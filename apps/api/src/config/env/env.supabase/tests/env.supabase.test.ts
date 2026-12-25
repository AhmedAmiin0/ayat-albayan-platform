import { describe, expect, it } from 'vitest';
import {
  googleStateSecrets,
  kickSecrets,
  serverDb,
  signInEnv,
  supabaseSchema,
} from '@/config/env/env.supabase';

const URL_ = 'http://127.0.0.1:54321';
const OWN = 'o'.repeat(32);
const envOf = (more: Record<string, string> = {}) =>
  supabaseSchema.parse({ SUPABASE_URL: URL_, SUPABASE_SERVICE_ROLE_KEY: 'k', ...more });

describe('nothing new set', () => {
  it("gives today's address and key, and no address for rows", () => {
    expect(serverDb(envOf())).toEqual({ url: URL_, key: 'k', rowsUrl: undefined });
    expect(signInEnv(envOf())).toEqual({ supabaseUrl: URL_, signInKey: 'k' });
    expect(signInEnv(envOf({ SUPABASE_ANON_KEY: 'anon' })).signInKey).toBe('anon');
  });

  it('gives the service key alone for both secrets', () => {
    expect(kickSecrets(envOf())).toEqual(['k']);
    expect(googleStateSecrets(envOf())).toEqual(['k']);
  });
});

describe('SUPABASE_SECRET_KEY', () => {
  const env = envOf({ SUPABASE_SECRET_KEY: 'sb_secret_test' });

  it('goes before the service key; the anon key still signs in first', () => {
    expect(serverDb(env).key).toBe('sb_secret_test');
    expect(signInEnv(env).signInKey).toBe('sb_secret_test');
    expect(signInEnv({ ...env, SUPABASE_ANON_KEY: 'anon' }).signInKey).toBe('anon');
  });

  it('alone changes neither of the two secrets', () => {
    expect(kickSecrets(env)).toEqual(['k']);
    expect(googleStateSecrets(env)).toEqual(['k']);
  });
});

describe('SUPABASE_ROWS_URL', () => {
  it('is the address of rows and of password checks; the client keeps the public one', () => {
    const env = envOf({ SUPABASE_ROWS_URL: 'http://db:8000' });
    expect(serverDb(env)).toEqual({ url: URL_, key: 'k', rowsUrl: 'http://db:8000' });
    expect(signInEnv(env).supabaseUrl).toBe('http://db:8000');
  });
});

describe('an own secret', () => {
  it('comes first, the service key after it, each for its own use only', () => {
    const kick = envOf({ WORKER_KICK_SECRET: OWN });
    expect(kickSecrets(kick)).toEqual([OWN, 'k']);
    expect(googleStateSecrets(kick)).toEqual(['k']);
    const google = envOf({ GOOGLE_STATE_SECRET: OWN });
    expect(googleStateSecrets(google)).toEqual([OWN, 'k']);
    expect(kickSecrets(google)).toEqual(['k']);
  });
});

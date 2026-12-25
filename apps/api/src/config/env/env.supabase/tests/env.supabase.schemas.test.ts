import { describe, expect, it } from 'vitest';
import { loadEnv } from '@/config/env/env';
import { SUPABASE_SHAPE, supabaseSchema } from '@/config/env/env.supabase';

const TODAY = {
  SUPABASE_URL: 'http://127.0.0.1:54321',
  SUPABASE_JWT_SECRET: 'x'.repeat(32),
  SUPABASE_SERVICE_ROLE_KEY: 'k',
  SUPABASE_ANON_KEY: 'anon',
};
const NEW_KEYS = [
  'SUPABASE_SECRET_KEY',
  'SUPABASE_ROWS_URL',
  'AUTH_ISSUERS',
  'WORKER_KICK_SECRET',
  'GOOGLE_STATE_SECRET',
] as const;

const messageOf = (source: Record<string, string>): string => {
  try {
    loadEnv({ ...TODAY, ...source });
    return '';
  } catch (e) {
    return String(e);
  }
};

describe('the Supabase settings: nothing new set', () => {
  it("today's four values parse to exactly today's four values", () => {
    expect(supabaseSchema.parse(TODAY)).toStrictEqual(TODAY);
  });

  it.each(NEW_KEYS)('%s: blank means unset', (key) => {
    expect(SUPABASE_SHAPE[key].parse('')).toBeUndefined();
    expect(SUPABASE_SHAPE[key].parse('  ')).toBeUndefined();
    expect(loadEnv({ ...TODAY, [key]: '' })[key]).toBeUndefined();
  });
});

describe('a wrong value stops the start', () => {
  it.each([
    ['SUPABASE_ROWS_URL', 'nope'],
    ['SUPABASE_ROWS_URL', 'https://rows.test/path'],
    ['SUPABASE_ROWS_URL', 'https://rows.test/'],
    ['SUPABASE_ROWS_URL', 'https://rows.test?x=1'],
    ['SUPABASE_ROWS_URL', 'ftp://rows.test'],
    ['SUPABASE_ROWS_URL', 'http://rows.test'],
    ['SUPABASE_ROWS_URL', 'http://10.rows.test'],
    ['SUPABASE_ROWS_URL', 'http://8.8.8.8:8000'],
    ['SUPABASE_ROWS_URL', 'http://134744072:8000'],
    ['SUPABASE_ROWS_URL', 'http://0x08080808:8000'],
    ['SUPABASE_ROWS_URL', 'http://172.32.0.1:8000'],
    ['SUPABASE_ROWS_URL', 'http://100.63.255.255:8000'],
    ['SUPABASE_ROWS_URL', 'http://100.128.0.1:8000'],
    ['SUPABASE_ROWS_URL', 'http://[2001:db8::1]:8000'],
    ['SUPABASE_ROWS_URL', 'http://user:pw@db:8000'],
    ['AUTH_ISSUERS', 'nope'],
    ['AUTH_ISSUERS', 'http://other.test/auth/v1'],
    ['AUTH_ISSUERS', 'https://other.test/auth/v1/'],
    ['AUTH_ISSUERS', 'https://other.test/auth/v1,'],
    ['AUTH_ISSUERS', 'https://user:pw@other.test/auth/v1'],
    ['AUTH_ISSUERS', 'https://other.test/auth/v1|'],
    ['AUTH_ISSUERS', 'https://other.test/auth/v1|http://keys.test/jwks.json'],
    ['AUTH_ISSUERS', 'https://other.test/auth/v1|https://user:pw@keys.test/jwks.json'],
    ['AUTH_ISSUERS', 'https://other.test/auth/v1|https://a.test/k|https://b.test/k'],
    ['WORKER_KICK_SECRET', 'short'],
    ['GOOGLE_STATE_SECRET', 'short'],
    ['WORKER_KICK_SECRET', 'x'.repeat(31)],
    ['GOOGLE_STATE_SECRET', 'x'.repeat(31)],
  ])('%s=%s, and the error names the setting', (key, value) => {
    expect(messageOf({ [key]: value })).toContain(key);
  });

  it.each([
    ['WORKER_KICK_SECRET', 'short'],
    ['GOOGLE_STATE_SECRET', 'short'],
    ['SUPABASE_ROWS_URL', 'http://user:pw-text@db:8000'],
    ['AUTH_ISSUERS', 'https://user:pw-text@other.test/auth/v1'],
  ])('the error of %s never holds its value', (key, value) => {
    expect(messageOf({ [key]: value })).not.toContain(value);
    expect(messageOf({ [key]: value })).not.toContain('pw-text');
  });
});

describe('AUTH_ISSUERS', () => {
  it('reads both forms of an entry; the key list defaults to the well-known address', () => {
    const list = 'https://a.test/auth/v1, https://b.test/auth/v1|https://keys.test/b.json';
    expect(SUPABASE_SHAPE.AUTH_ISSUERS.parse(list)).toEqual([
      {
        issuer: 'https://a.test/auth/v1',
        keysUrl: 'https://a.test/auth/v1/.well-known/jwks.json',
      },
      { issuer: 'https://b.test/auth/v1', keysUrl: 'https://keys.test/b.json' },
    ]);
  });

  it('takes plain http on localhost', () => {
    const [entry] = SUPABASE_SHAPE.AUTH_ISSUERS.parse('http://localhost:54321/auth/v1') ?? [];
    expect(entry?.issuer).toBe('http://localhost:54321/auth/v1');
  });
});

describe('SUPABASE_ROWS_URL', () => {
  it.each([
    'https://rows.test',
    'http://db:8000',
    'http://localhost:8000',
    'http://127.0.0.1:8000',
    'http://10.0.0.5:8000',
    'http://172.16.0.1:8000',
    'http://172.31.0.1:8000',
    'http://192.168.1.2:8000',
    'http://100.64.0.1:8000',
  ])('takes %s', (url) => {
    expect(SUPABASE_SHAPE.SUPABASE_ROWS_URL.parse(url)).toBe(url);
  });
});

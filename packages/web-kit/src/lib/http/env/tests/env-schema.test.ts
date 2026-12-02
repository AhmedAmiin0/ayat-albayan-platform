import { parsePublicEnv } from '@ab/client-core';
import { describe, expect, it } from 'vitest';
import { webEnvSchema } from '@ab/web-kit/lib/http/env/env.schemas';

const VALID = {
  VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
  VITE_SUPABASE_ANON_KEY: 'anon',
  VITE_API_URL: 'http://localhost:3000',
};

describe('webEnvSchema: the web public env (rule 12)', () => {
  it('the local env parses to the same values', () => {
    expect(parsePublicEnv(webEnvSchema, VALID)).toMatchObject({
      supabaseUrl: VALID.VITE_SUPABASE_URL,
      supabaseAnonKey: 'anon',
      apiUrl: VALID.VITE_API_URL,
    });
  });

  it('a malformed API URL fails and names VITE_API_URL', () => {
    const raw = { ...VALID, VITE_API_URL: 'localhost:3000' };
    expect(() => parsePublicEnv(webEnvSchema, raw)).toThrow('VITE_API_URL: not an http(s) URL');
  });

  it('a missing required value fails and names it', () => {
    const raw = { ...VALID, VITE_SUPABASE_ANON_KEY: undefined };
    expect(() => parsePublicEnv(webEnvSchema, raw)).toThrow('VITE_SUPABASE_ANON_KEY: missing');
  });

  it('unset optional values take today’s fallbacks', () => {
    expect(parsePublicEnv(webEnvSchema, VALID)).toMatchObject({
      inboxRefreshMs: 10_000,
      inboxListRefreshMs: 15_000,
      threadFullRefreshMs: 60_000,
      familyOrigin: '',
      staffOrigin: '',
    });
  });

  it('a malformed optional value keeps today’s fallback', () => {
    const raw = { ...VALID, VITE_INBOX_REFRESH_MS: 'abc', VITE_FAMILY_ORIGIN: 'family.test' };
    expect(parsePublicEnv(webEnvSchema, raw)).toMatchObject({
      inboxRefreshMs: 10_000,
      familyOrigin: '',
    });
  });

  it('the e2e interval override reaches every inbox interval', () => {
    const raw = { ...VALID, VITE_INBOX_REFRESH_MS: '1000' };
    expect(parsePublicEnv(webEnvSchema, raw)).toMatchObject({
      inboxRefreshMs: 1_000,
      inboxListRefreshMs: 1_000,
      threadFullRefreshMs: 1_000,
    });
  });
});

import { FAMILY_WEB_ORIGIN, parsePublicEnv } from '@ab/client-core';
import { mobileEnvSchema } from '../env.schemas';

const BUILD = {
  EXPO_PUBLIC_SUPABASE_URL: 'https://db.example.test',
  EXPO_PUBLIC_SUPABASE_ANON_KEY: 'anon',
  EXPO_PUBLIC_API_URL: 'https://api.example.test',
  EXPO_PUBLIC_FAMILY_WEB_URL: 'https://family.example.test',
};

describe('mobileEnvSchema: the phone public env (rule 12)', () => {
  it('a release build env parses to the same values', () => {
    expect(parsePublicEnv(mobileEnvSchema, BUILD)).toEqual({
      supabaseUrl: BUILD.EXPO_PUBLIC_SUPABASE_URL,
      supabaseAnonKey: 'anon',
      apiUrl: BUILD.EXPO_PUBLIC_API_URL,
      familyWebUrl: BUILD.EXPO_PUBLIC_FAMILY_WEB_URL,
    });
  });

  it('the family web host drops a trailing slash, so a file path can follow it', () => {
    const raw = { ...BUILD, EXPO_PUBLIC_FAMILY_WEB_URL: 'https://family.example.test/' };
    expect(parsePublicEnv(mobileEnvSchema, raw).familyWebUrl).toBe('https://family.example.test');
  });

  it('a malformed API URL fails and names EXPO_PUBLIC_API_URL', () => {
    const raw = { ...BUILD, EXPO_PUBLIC_API_URL: 'api.example.test' };
    expect(() => parsePublicEnv(mobileEnvSchema, raw)).toThrow(
      'EXPO_PUBLIC_API_URL: not an http(s) URL',
    );
  });

  it('unset values take today’s local fallbacks', () => {
    expect(parsePublicEnv(mobileEnvSchema, {})).toEqual({
      supabaseUrl: 'http://127.0.0.1:54321',
      supabaseAnonKey: '',
      apiUrl: 'http://localhost:3000',
      familyWebUrl: FAMILY_WEB_ORIGIN,
    });
  });
});

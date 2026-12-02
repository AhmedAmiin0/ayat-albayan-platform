import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { envHttpUrl, envText, parsePublicEnv } from '@ab/client-core';

const schema = z.object({ A_URL: envHttpUrl, A_KEY: envText, A_OPT: z.string().optional() });

describe('parsePublicEnv: a build env read through one schema', () => {
  it('a valid env → its parsed values', () => {
    const raw = { A_URL: 'https://api.example.test', A_KEY: 'anon' };
    expect(parsePublicEnv(schema, raw)).toEqual(raw);
  });

  it('a malformed URL fails and names the variable', () => {
    const raw = { A_URL: 'api.example.test', A_KEY: 'anon' };
    expect(() => parsePublicEnv(schema, raw)).toThrow('A_URL: not an http(s) URL');
  });

  it('a non-http protocol is malformed', () => {
    const raw = { A_URL: 'ftp://api.example.test', A_KEY: 'anon' };
    expect(() => parsePublicEnv(schema, raw)).toThrow('A_URL: not an http(s) URL');
  });

  it('an unset or blank required value fails as missing, naming each variable', () => {
    expect(() => parsePublicEnv(schema, { A_KEY: '' })).toThrow(
      'Public env: A_URL: missing; A_KEY: missing',
    );
  });

  it('an optional value may be unset', () => {
    const raw = { A_URL: 'http://localhost:3000', A_KEY: 'k' };
    expect(parsePublicEnv(schema, raw).A_OPT).toBeUndefined();
  });
});

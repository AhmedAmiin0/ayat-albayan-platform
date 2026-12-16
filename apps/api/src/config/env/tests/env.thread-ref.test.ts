import { describe, expect, it } from 'vitest';
import { loadEnv } from '@/config/env/env';

const BASE = { SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_SERVICE_ROLE_KEY: 'k' };

describe('env: teacher thread ref secret (optional, >= 32 chars)', () => {
  it('unset or blank is unset; a value is trimmed', () => {
    expect(loadEnv(BASE).TEACHER_THREAD_REF_SECRET).toBeUndefined();
    expect(
      loadEnv({ ...BASE, TEACHER_THREAD_REF_SECRET: ' ' }).TEACHER_THREAD_REF_SECRET,
    ).toBeUndefined();
    const secret = ` ${'s'.repeat(32)} `;
    expect(loadEnv({ ...BASE, TEACHER_THREAD_REF_SECRET: secret }).TEACHER_THREAD_REF_SECRET).toBe(
      's'.repeat(32),
    );
  });

  it('a secret shorter than 32 characters fails the boot', () => {
    expect(() => loadEnv({ ...BASE, TEACHER_THREAD_REF_SECRET: 'short' })).toThrow();
  });
});

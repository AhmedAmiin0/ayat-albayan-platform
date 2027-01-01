import type { UserRole } from '@ab/catalog';
import { QueryClient } from '@tanstack/react-query';
import { isRedirect } from '@tanstack/react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { meQuery } from '@ab/web-kit';
import { enterJoin } from '@/features/join';

const signOut = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('@ab/web-kit/auth/sign-in/sign-in', () => ({ signOut }));
const STAFF = 'https://app.example.org';
const env = vi.hoisted(() => ({ staffOrigin: '' }));
vi.mock('@ab/web-kit/lib/http/env', async (orig) => {
  const real = await orig<{ env: object }>();
  return { ...real, env: Object.assign(env, { ...real.env, staffOrigin: '' }) };
});

const TOKEN = 'Ab_-012345678901234567890123456789012345678';
const client = (role: UserRole | null) => {
  const queryClient = new QueryClient();
  const me = role ? { id: 'u1', email: null, role, permissions: [] } : null;
  queryClient.setQueryData(meQuery.queryKey, me);
  return queryClient;
};
async function goesTo(id: string, role: UserRole | null = null) {
  const error = await enterJoin(client(role), id).then(
    () => null,
    (e: unknown) => e,
  );
  return isRedirect(error) ? error.options : null;
}

beforeEach(() => {
  env.staffOrigin = STAFF;
  signOut.mockClear();
});

describe('/join/<43 characters>: a meeting invitation (docs/81 §6)', () => {
  it.each([null, 'guardian', 'student', 'teacher', 'admin'] as const)(
    'a %s visitor goes to the meeting’s page before any login guard',
    async (role) => {
      expect(await goesTo(TOKEN, role)).toMatchObject({
        href: `${STAFF}/m/${TOKEN}`,
        replace: true,
      });
      expect(signOut).not.toHaveBeenCalled();
    },
  );

  it('only an exact token leaves the site; anything else goes to the portal', async () => {
    const bad = [
      TOKEN.slice(1),
      `${TOKEN}a`,
      `${TOKEN.slice(1)}.`,
      '//evil.example.org/0123456789012345678901234',
      `${TOKEN}@evil.example.org`,
      `https://evil.example.org/m/${TOKEN}`,
    ];
    for (const id of bad) {
      const to = await goesTo(id, 'guardian');
      expect(to).toMatchObject({ to: '/portal' });
      expect(to).not.toHaveProperty('href');
    }
  });

  it('no staff address configured: the portal, never a relative or empty address', async () => {
    env.staffOrigin = '';
    const to = await goesTo(TOKEN);
    expect(to).toMatchObject({ to: '/portal' });
    expect(to).not.toHaveProperty('href');
  });
});

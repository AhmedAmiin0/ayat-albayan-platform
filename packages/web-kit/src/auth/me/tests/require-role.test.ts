import { isRedirect } from '@tanstack/react-router';
import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import { requireRole, type Me } from '@ab/web-kit/auth/me/me';

vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: { auth: {} } }));

const ADMIN: Me = { id: 'u1', email: null, role: 'admin', permissions: [] };

function clientWith(me: Me | null): QueryClient {
  const client = new QueryClient();
  client.setQueryData(['auth', 'me'], me);
  return client;
}

async function thrownBy(run: Promise<unknown>): Promise<unknown> {
  return run.then(
    () => null,
    (error: unknown) => error,
  );
}

describe('requireRole', () => {
  it('lets a login holding the role through', async () => {
    await expect(requireRole(clientWith(ADMIN), 'admin')).resolves.toEqual(ADMIN);
  });

  it('accepts any of several roles', async () => {
    await expect(requireRole(clientWith(ADMIN), ['teacher', 'admin'])).resolves.toEqual(ADMIN);
  });

  it('sends a login with another role to /login', async () => {
    const error = await thrownBy(requireRole(clientWith(ADMIN), 'teacher'));
    expect(isRedirect(error)).toBe(true);
  });

  it('sends a login with no role to /login', async () => {
    const error = await thrownBy(requireRole(clientWith({ ...ADMIN, role: null }), 'admin'));
    expect(isRedirect(error)).toBe(true);
  });

  it('sends a signed-out visitor to /login, carrying the page asked for', async () => {
    const error = await thrownBy(requireRole(clientWith(null), 'admin', '/students?page=2'));
    expect(isRedirect(error)).toBe(true);
    expect(isRedirect(error) && error.options.search).toEqual({ redirect: '/students?page=2' });
  });
});

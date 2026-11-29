import { ApiError } from '@ab/client-core';
import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { signIn, signOut } from '@ab/web-kit/auth/sign-in/sign-in';
import { mockCall } from '@ab/testing/mock-call';

const auth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
}));
const mockApi = mockCall();
const reportSession = vi.hoisted(() => vi.fn());

vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: { auth } }));
vi.mock('@ab/web-kit/lib/http/api/api', () => ({
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/session-activity/session-activity', () => ({ reportSession }));

const creds = { email: 'admin@ab.local', password: 'secret-123' };

describe('signIn (R-AUTH-01)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockApi.reset();
    auth.getSession.mockResolvedValue({ data: { session: { access_token: 'tok' } } });
  });

  it('returns the role home on success', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    mockApi.onRead(() => ({ id: 'u1', email: creds.email, role: 'teacher' }));
    await expect(signIn(creds, new QueryClient())).resolves.toEqual({ ok: true, home: '/teacher' });
    expect(reportSession).toHaveBeenCalledWith('login');
  });

  it('shows the Arabic error on bad credentials', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: new Error('Invalid login') });
    const result = await signIn(creds, new QueryClient());
    expect(result).toEqual({ ok: false, error: t.auth.invalidCredentials });
    expect(mockApi.reads()).toHaveLength(0);
    expect(reportSession).toHaveBeenCalledWith('loginFailed');
  });

  it('signs out users without a profile role', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    mockApi.onRead(() => ({ id: 'u1', email: creds.email, role: null }));
    const result = await signIn(creds, new QueryClient());
    expect(result).toEqual({ ok: false, error: t.auth.noRole });
    expect(auth.signOut).toHaveBeenCalled();
  });

  it('signs out and says so when the account is disabled (403 account_disabled)', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    mockApi.onRead(() => Promise.reject(new ApiError(403, { code: 'account_disabled' })));
    const result = await signIn(creds, new QueryClient());
    expect(result).toEqual({ ok: false, error: t.users.errors.account_disabled });
    expect(auth.signOut).toHaveBeenCalled();
  });

  it('lets any other API failure through', async () => {
    auth.signInWithPassword.mockResolvedValue({ error: null });
    mockApi.onRead(() =>
      Promise.reject(Object.assign(new Error('API 500'), { status: 500, body: null })),
    );
    await expect(signIn(creds, new QueryClient())).rejects.toThrow('API 500');
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it('reports the sign-out before the token is dropped («سجل النشاط»)', async () => {
    const order: string[] = [];
    reportSession.mockImplementation(async () => void order.push('report'));
    auth.signOut.mockImplementation(async () => void order.push('signOut'));
    await signOut(new QueryClient());
    expect(reportSession).toHaveBeenCalledWith('logout');
    expect(order).toEqual(['report', 'signOut']);
  });
});

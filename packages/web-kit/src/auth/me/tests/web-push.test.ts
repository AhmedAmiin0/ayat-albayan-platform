import { ApiError } from '@ab/client-core';
import { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signIn } from '@ab/web-kit/auth/sign-in';
import { mockCall } from '@ab/testing/mock-call';

const order = vi.hoisted(() => [] as string[]);
const auth = vi.hoisted(() => ({
  signOut: vi.fn(async () => void order.push('signOut')),
  signInWithPassword: vi.fn(async () => ({ error: null })),
  getSession: vi.fn(async () => ({ data: { session: { access_token: 'tok' } } })),
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', () => ({
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({ supabase: { auth } }));
vi.mock('@ab/web-kit/auth/session-activity/session-activity', () => ({
  reportSession: vi.fn(async () => undefined),
}));
vi.mock('@ab/web-kit/push/web-push', () => ({
  forgetWebPush: vi.fn(async () => void order.push('forget')),
}));

const creds = { email: 'a@example.com', password: 'x' };

beforeEach(() => {
  order.length = 0;
  mockApi.reset();
});

describe('the forced sign-outs drop this browser’s push subscription first', () => {
  it('account_disabled (403): forget, then sign out', async () => {
    mockApi.onRead(() => Promise.reject(new ApiError(403, { code: 'account_disabled' })));
    await signIn(creds, new QueryClient());
    // The first forget is the sign-in's own (a leftover from the previous user).
    expect(order).toEqual(['forget', 'forget', 'signOut']);
  });

  it('a login without a role: forget, then sign out', async () => {
    mockApi.onRead(() => ({ id: 'u1', email: creds.email, role: null }));
    await signIn(creds, new QueryClient());
    expect(order).toEqual(['forget', 'forget', 'signOut']);
  });
});

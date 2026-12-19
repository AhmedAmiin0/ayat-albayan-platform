import { currentServerNow } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { meQuery, t, type Me } from '@ab/web-kit';
import { PROFILE, renderWithClient } from '@/features/people/account/account-test-kit';
import { AccountPage } from '@/features/people/account/AccountPage';

const api = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => api.call(request),
}));

const words = t.account.mcp;
const token = 'ab_mcp_' + 'a'.repeat(43);
const soon = () => new Date(currentServerNow().getTime() + 10_000).toISOString();
const down = () => Promise.reject(new Error('down'));
const statusReads = () => api.reads().filter((row) => row.path === '/auth/mcp').length;

beforeEach(() => {
  api.reset();
  api.answer('GET', '/auth/mcp', { expiresAt: null });
  const expiresAt = new Date(currentServerNow().getTime() + 3_600_000).toISOString();
  api.answer('POST', '/auth/mcp', { token, expiresAt });
});
afterEach(() => vi.useRealTimers());

async function open(role: 'admin' | 'teacher', granted: boolean) {
  api.answer('GET', '/me/profile', { ...PROFILE, role: { ...PROFILE.role, base: role } });
  const { client } = renderWithClient(<AccountPage tab="security" onTab={vi.fn()} />);
  const me: Me = {
    id: PROFILE.id,
    role,
    email: null,
    permissions: granted ? ['mcp.use'] : [],
  };
  client.setQueryData(meQuery.queryKey, me);
  await screen.findByRole('region', { name: t.account.password.title });
}

describe('MCP account security', () => {
  it.each([
    ['teacher', true],
    ['admin', false],
  ] as const)('hides access for %s with grant %s', async (role, granted) => {
    await open(role, granted);
    expect(screen.queryByText(words.title)).toBeNull();
    expect(api.reads().some((row) => row.path === '/auth/mcp')).toBe(false);
  });

  it('offers a retry when the status cannot be read', async () => {
    api.reset('read');
    api.onRead(down);
    await open('admin', true);
    expect(await screen.findByText(words.loadError)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.account.retry })).toBeTruthy();
    expect(screen.queryByRole('button', { name: words.create })).toBeNull();
  });

  it('issues, hides, replaces and revokes the current credential', async () => {
    await open('admin', true);
    fireEvent.click(await screen.findByRole('button', { name: words.create }));
    expect(await screen.findByDisplayValue(token)).toBeTruthy();
    expect(screen.getByText(words.once)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: words.hide }));
    expect(screen.queryByDisplayValue(token)).toBeNull();
    expect(screen.getByText(words.replaceHint)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: words.replace }));
    expect(await screen.findByDisplayValue(token)).toBeTruthy();
    expect(screen.queryByRole('button', { name: words.replace })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: words.revoke }));
    await waitFor(() => expect(screen.getByText(words.revoked)).toBeTruthy());
    expect(screen.queryByDisplayValue(token)).toBeNull();
    expect(api.writes().map((entry) => entry.method)).toEqual(['POST', 'POST', 'DELETE']);
  });

  it('stops reading after a failed refresh and disables Retry while it reads', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    api.reset('read');
    const expiresAt = soon();
    const replies = [() => Promise.resolve({ expiresAt }), down];
    const hang = () => new Promise<never>(() => undefined);
    api.onRead((request) =>
      request.path === '/auth/mcp' ? (replies[statusReads() - 1] ?? hang)() : down(),
    );
    await open('admin', true);
    expect(await screen.findByRole('button', { name: words.replace })).toBeTruthy();
    await vi.advanceTimersByTimeAsync(12_000);
    const retry = await screen.findByRole('button', { name: t.account.retry });
    await vi.advanceTimersByTimeAsync(5_000);
    expect(statusReads()).toBe(2);
    fireEvent.click(retry);
    await waitFor(() => expect(retry).toHaveProperty('disabled', true));
    expect(statusReads()).toBe(3);
  });

  it('says the token expired and drops its note once the server stops reporting it', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    api.answer('POST', '/auth/mcp', { token, expiresAt: soon() });
    const noted = () => [words.copied, words.copyError].some((n) => screen.queryByText(n) !== null);
    await open('admin', true);
    fireEvent.click(await screen.findByRole('button', { name: words.create }));
    fireEvent.click(await screen.findByRole('button', { name: words.copy }));
    await waitFor(() => expect(noted()).toBe(true));
    expect(screen.queryByText(words.expired)).toBeNull();
    await vi.advanceTimersByTimeAsync(12_000);
    expect(await screen.findByText(words.expired)).toBeTruthy();
    expect(noted()).toBe(false);
    expect(screen.queryByDisplayValue(token)).toBeNull();
    expect(screen.getByRole('button', { name: words.create })).toBeTruthy();
  });
});

import { currentServerNow } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

beforeEach(() => {
  api.reset();
  api.answer('GET', '/auth/mcp', { expiresAt: null });
  const expiresAt = new Date(currentServerNow().getTime() + 3_600_000).toISOString();
  api.answer('POST', '/auth/mcp', { token, expiresAt });
});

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
    api.onRead(() => Promise.reject(new Error('down')));
    await open('admin', true);
    expect(await screen.findByText(words.loadError)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.account.retry })).toBeTruthy();
    expect(screen.queryByRole('button', { name: words.create })).toBeNull();
  });

  it('issues once, hides the secret, and revokes the current credential', async () => {
    await open('admin', true);
    fireEvent.click(await screen.findByRole('button', { name: words.create }));
    expect(await screen.findByDisplayValue(token)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: words.hide }));
    expect(screen.queryByDisplayValue(token)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: words.revoke }));
    await waitFor(() => expect(screen.getByText(words.revoked)).toBeTruthy());
    expect(api.writes().map((entry) => entry.method)).toEqual(['POST', 'DELETE']);
  });
});

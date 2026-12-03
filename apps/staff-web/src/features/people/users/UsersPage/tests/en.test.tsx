import en from '@ab/shared/i18n/en.json';
import { screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { UsersPage } from '@/features/people/users/UsersPage/UsersPage';
import { fakeApi, granted, renderWithClient } from '@/features/people/users/users-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

vi.mock('@ab/web-kit/lib/i18n/i18n', async (orig) => ({ ...(await orig<object>()), t: en }));
vi.mock('@ab/web-kit/lib/i18n/locale', async (orig) => ({
  ...(await orig<object>()),
  locale: 'en',
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: (p: string) => granted.has(p) }),
}));

describe('UsersPage, English', () => {
  it('title, action, role and status read in English', async () => {
    granted.add('users.write');
    mockApi.onRead(byPath(fakeApi()));
    renderWithClient(<UsersPage tab="accounts" onTab={() => undefined} />);
    expect(await screen.findByRole('button', { name: 'New user' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Users' })).toBeTruthy();
    expect(await screen.findByText('Disabled')).toBeTruthy();
    expect(screen.getAllByText('Student').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Never signed in').length).toBeGreaterThan(0);
  });
});

import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { UsersPage } from '@/features/people/users/UsersPage/UsersPage';
import { fakeApi, granted, renderWithClient } from '@/features/people/users/users-test-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [...granted], can: (p: string) => granted.has(p) }),
}));

const lastListPath = () =>
  mockApi
    .reads()
    .map((r) => r.path)
    .filter((p) => p.startsWith('/users?'))
    .at(-1) ?? '';

describe('UsersPage «المستخدمون»', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.onRead(byPath(fakeApi()));
    mockApi.reset('write');
    granted.clear();
    granted.add('users.read');
    granted.add('users.write');
  });

  it('lists users with role, linked record and status, asking for page 1', async () => {
    renderWithClient(<UsersPage tab="accounts" onTab={() => undefined} />);
    expect(await screen.findByRole('button', { name: 'سارة أحمد' })).toBeTruthy();
    expect(screen.getByText('sara@ab.co')).toBeTruthy();
    expect(screen.getAllByText('AB-0007').length).toBeGreaterThan(0);
    expect(screen.getByText(t.users.status.disabled)).toBeTruthy();
    expect(screen.getAllByText(t.users.never).length).toBeGreaterThan(0);
    expect(screen.getByText(t.users.count.replace('{n}', '2'))).toBeTruthy();
    expect(lastListPath()).toBe('/users?page=1&pageSize=20');
  });

  it('role and status filters go to the API and show as chips', async () => {
    renderWithClient(<UsersPage tab="accounts" onTab={() => undefined} />);
    await screen.findByRole('button', { name: 'سارة أحمد' });
    fireEvent.click(screen.getByRole('button', { name: new RegExp(t.table.filter) }));
    const panel = await screen.findByRole('dialog');
    fireEvent.change(within(panel).getByLabelText(t.users.filters.role), {
      target: { value: 'student' },
    });
    await waitFor(() => expect(lastListPath()).toContain('role=student'));
    fireEvent.change(within(panel).getByLabelText(t.users.filters.status), {
      target: { value: 'disabled' },
    });
    await waitFor(() => expect(lastListPath()).toContain('status=disabled'));
    expect(lastListPath()).toContain('page=1');
  });

  it('searches by text after a short pause', async () => {
    renderWithClient(<UsersPage tab="accounts" onTab={() => undefined} />);
    await screen.findByRole('button', { name: 'سارة أحمد' });
    fireEvent.change(screen.getByRole('textbox', { name: t.common.search }), {
      target: { value: 'sara' },
    });
    await waitFor(() => expect(lastListPath()).toContain('q=sara'));
  });

  it('opens «مستخدم جديد» for users.write', async () => {
    renderWithClient(<UsersPage tab="accounts" onTab={() => undefined} />);
    fireEvent.click(await screen.findByRole('button', { name: t.users.new }));
    expect(screen.getByRole('dialog', { name: t.users.create.title })).toBeTruthy();
  });

  it('hides «مستخدم جديد» without users.write', async () => {
    granted.delete('users.write');
    renderWithClient(<UsersPage tab="accounts" onTab={() => undefined} />);
    await screen.findByRole('button', { name: 'سارة أحمد' });
    expect(screen.queryByRole('button', { name: t.users.new })).toBeNull();
  });
});

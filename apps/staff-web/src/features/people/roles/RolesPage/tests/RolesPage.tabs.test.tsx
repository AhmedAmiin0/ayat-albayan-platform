import type { RoleView, StaffUserView } from '@ab/catalog';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { RolesPage, type RolesTab } from '@/features/people/roles/RolesPage';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const P = t.permissions.page;
const ROLE: RoleView = {
  id: 'r1',
  key: 'teacher',
  name_ar: 'دور تجريبي',
  name_en: null,
  base_role: 'teacher',
  is_system: false,
  permissions: [],
  users: 1,
};
const USER: StaffUserView = {
  id: 'u1',
  full_name: 'مستخدم تجريبي',
  role: 'teacher',
  role_id: 'r1',
};

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

function show(tab: RolesTab, onTab = vi.fn()) {
  render(
    <QueryClientProvider client={client()}>
      <RolesPage tab={tab} onTab={onTab} />
    </QueryClientProvider>,
  );
  return onTab;
}

const answer = (path: string) => (path === '/roles/staff-users' ? [USER] : [ROLE]);

describe('RolesPage: one list per view (UX-R2-19)', () => {
  beforeEach(() => apiFetch.mockReset().mockImplementation(async (path: string) => answer(path)));

  it('the roles tab shows the roles only and switches to users', async () => {
    const onTab = show('roles');
    expect(await screen.findByText('دور تجريبي')).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.getByRole('tabpanel')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: new RegExp(P.users) }));
    expect(onTab).toHaveBeenCalledWith('users');
  });

  it('the users tab shows the role selectors and no roles table', async () => {
    show('users');
    const name = `${P.role}: مستخدم تجريبي`;
    expect(await screen.findByRole('combobox', { name })).toBeTruthy();
    expect(screen.queryByRole('button', { name: `${P.edit} دور تجريبي` })).toBeNull();
  });

  it('shows a skeleton while loading, not plain text', async () => {
    show('roles');
    expect(screen.getByRole('status').textContent).toContain(t.common.loading);
    expect(await screen.findByText('دور تجريبي')).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('a failed load shows the kit alert with a retry that asks again', async () => {
    apiFetch.mockRejectedValue(new Error('down'));
    show('roles');
    expect(await screen.findByRole('alert')).toBeTruthy();
    apiFetch.mockImplementation(async (path: string) => answer(path));
    fireEvent.click(screen.getByRole('button', { name: t.common.retry }));
    expect(await screen.findByText('دور تجريبي')).toBeTruthy();
  });
});

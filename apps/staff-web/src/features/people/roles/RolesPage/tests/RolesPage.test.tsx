import { z } from 'zod';
import { GRANTABLE_PERMISSIONS, type RoleView, type StaffUserView } from '@ab/catalog';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { RolesPage, type RolesTab } from '@/features/people/roles/RolesPage';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const P = t.permissions.page;
const ADMIN: RoleView = {
  id: 'sys-admin',
  key: 'admin',
  name_ar: 'مدير النظام',
  name_en: null,
  base_role: 'admin',
  is_system: true,
  permissions: [...GRANTABLE_PERMISSIONS],
  users: 1,
};
const TEACHER: RoleView = {
  ...ADMIN,
  id: 'sys-teacher',
  key: 'teacher',
  name_ar: 'معلم/ة',
  base_role: 'teacher',
  permissions: ['reports.write'],
};
const GUARDIAN: RoleView = {
  ...ADMIN,
  id: 'sys-guardian',
  key: 'guardian',
  name_ar: 'ولي الأمر',
  base_role: 'guardian',
  permissions: [],
};
const USERS: StaffUserView[] = [
  { id: 'u2', full_name: 'سارة', role: 'teacher', role_id: 'sys-teacher' },
];

function renderPage(tab: RolesTab = 'roles') {
  mockApi.onRead(async ({ path }) =>
    path === '/roles/staff-users' ? USERS : [ADMIN, TEACHER, GUARDIAN],
  );
  render(
    <QueryClientProvider client={new QueryClient()}>
      <RolesPage tab={tab} onTab={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe('RolesPage «الأدوار والصلاحيات»', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('lists roles with the system ones marked', async () => {
    renderPage();
    expect((await screen.findAllByText('مدير النظام')).length).toBeGreaterThan(0);
    expect(screen.getAllByText(P.system).length).toBeGreaterThan(0);
  });

  it('the roles table scrolls sideways in its own named region, not the page (docs/66 §1.3)', async () => {
    renderPage();
    expect(await screen.findByRole('region', { name: P.roles })).toBeTruthy();
  });

  it('the users table scrolls sideways in its own named region too', async () => {
    renderPage('users');
    expect(await screen.findByRole('region', { name: P.users })).toBeTruthy();
  });

  it('the users tab gives each staff user a role selector', async () => {
    renderPage('users');
    const select = await screen.findByRole('combobox', { name: `${P.role}: سارة` });
    expect(within(select).queryByText('ولي الأمر')).toBeNull();
    mockApi.onWrite(() => USERS[0]);
    fireEvent.change(select, { target: { value: 'sys-admin' } });
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'PATCH',
        path: '/users/u2/role',
        body: { role_id: 'sys-admin' },
      }),
    );
  });

  it('creates a role «محاسب» with «تحديد الكل» on finance, then saves it', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: P.newRole }));
    const dialog = screen.getByRole('dialog', { name: P.newRole });
    fireEvent.change(within(dialog).getByLabelText(new RegExp(P.nameAr)), {
      target: { value: 'محاسب' },
    });
    fireEvent.click(
      within(dialog).getByRole('checkbox', {
        name: `${P.selectAll}: ${t.permissions.areas.finance}`,
      }),
    );
    fireEvent.click(
      within(dialog).getByRole('checkbox', { name: t.permissions.items['payments.write'] }),
    );
    mockApi.onWrite(() => ({ ...TEACHER, id: 'new' }));
    fireEvent.click(screen.getByRole('button', { name: P.save }));
    await waitFor(() => expect(mockApi.writes()).not.toHaveLength(0));
    const [method, path, body] =
      mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0] ?? [];
    expect([method, path]).toEqual(['POST', '/roles']);
    expect(body).toMatchObject({ name_ar: 'محاسب', base_role: 'admin' });
    const { permissions } = z.object({ permissions: z.array(z.string()) }).parse(body);
    expect(permissions).toContain('payments.read');
    expect(permissions).not.toContain('payments.write');
  });

  it('shows the system admin’s matrix ticked and locked', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: `${P.edit} مدير النظام` }));
    const dialog = screen.getByRole('dialog', { name: P.editRole });
    const box = within(dialog).getByRole('checkbox', {
      name: t.permissions.items['students.read'],
    });
    expect(box).toHaveProperty('checked', true);
    expect(box).toHaveProperty('disabled', true);
    expect(within(dialog).queryByRole('button', { name: P.delete })).toBeNull();
  });

  it('requires an Arabic name', async () => {
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: P.newRole }));
    fireEvent.click(screen.getByRole('button', { name: P.save }));
    expect(await screen.findByText(P.nameRequired)).toBeTruthy();
    expect(mockApi.writes()).toHaveLength(0);
  });
});

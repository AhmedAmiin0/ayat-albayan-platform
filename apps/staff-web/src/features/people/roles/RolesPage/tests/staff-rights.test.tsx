import { permissionGroups, type Permission, type RoleView } from '@ab/catalog';
import { PUBLIC_SETTING_DEFAULTS, type HrSwitches } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { publicConfigQuery, t } from '@ab/web-kit';
import { RolesPage } from '@/features/people/roles/RolesPage';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
afterEach(() => {
  mockApi.reset();
  client = new QueryClient();
});

const P = t.permissions.page;
const { areas, items } = t.permissions;
const STAFF_FILE = { hr_enabled: true, hr_staff_file_enabled: true };
const roleWith = (permissions: Permission[]): RoleView => ({
  id: '0b3c2d1e-0d0a-4c8e-9a51-2a6b0f6d9e12',
  key: 'custom-1',
  name_ar: 'محاسب',
  name_en: null,
  base_role: 'admin',
  is_system: false,
  permissions,
  users: 0,
});

let client = new QueryClient();
const switched = (on: Partial<HrSwitches>) =>
  client.setQueryData(publicConfigQuery.queryKey, {
    ...PUBLIC_SETTING_DEFAULTS,
    ...on,
    custom: {},
  });

/** The dialog of one role, over the parts of HR that are on. */
async function openRole(permissions: Permission[], on: Partial<HrSwitches> = {}) {
  const role = roleWith(permissions);
  mockApi.answer('GET', '/roles', [role]);
  mockApi.answer('PATCH', `/roles/${role.id}`, role);
  switched(on);
  render(
    <QueryClientProvider client={client}>
      <RolesPage tab="roles" onTab={vi.fn()} />
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByRole('button', { name: `${P.edit} ${role.name_ar}` }));
  return within(screen.getByRole('dialog', { name: P.editRole }));
}
type Dialog = Awaited<ReturnType<typeof openRole>>;
const sections = (dialog: Dialog) =>
  dialog.getAllByRole('group').map((section) => section.querySelector('legend')?.textContent);
const press = (dialog: Dialog, name: string) =>
  fireEvent.click(dialog.getByRole('checkbox', { name }));
async function savedRights(dialog: Dialog) {
  fireEvent.click(dialog.getByRole('button', { name: P.save }));
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  return mockApi.writes()[0]?.body;
}

describe('the staff rights in the matrix of a role (docs/81 §4)', () => {
  it('every part off: the sections of today', async () => {
    const dialog = await openRole([]);
    const today = permissionGroups().filter(({ area }) => area !== 'hr');
    expect(sections(dialog)).toEqual(today.map(({ area }) => areas[area]));
    expect(dialog.queryByText(items['staff.read'])).toBeNull();
  });

  it('the staff file on: its rights are offered, those of the pay run are not', async () => {
    const dialog = await openRole([], STAFF_FILE);
    const staff = within(dialog.getByRole('group', { name: areas.hr }));
    expect(staff.getByRole('checkbox', { name: items['staff.papers'] })).toBeTruthy();
    expect(dialog.queryByText(items['staffpay.read'])).toBeNull();
  });

  it('a role that holds rights it does not show keeps them when it is saved', async () => {
    const dialog = await openRole(['staff.read', 'staffpay.write']);
    press(dialog, items['students.read']);
    const permissions = ['students.read', 'staff.read', 'staffpay.write'];
    expect(await savedRights(dialog)).toMatchObject({ permissions });
  });

  it('a part switched on while a role is open: the save says that its staff rights were not seen', async () => {
    const dialog = await openRole(['students.read']);
    act(() => void switched(STAFF_FILE));
    fireEvent.click(await dialog.findByRole('checkbox', { name: items['staff.read'] }));
    const body = { permissions: ['students.read', 'staff.read'], seen: ['students.read'] };
    expect(await savedRights(dialog)).toMatchObject(body);
  });

  it('«select all» of the staff rights ticks and clears only what is shown', async () => {
    const dialog = await openRole(['staff.read', 'staffpay.write'], STAFF_FILE);
    const all = `${P.selectAll}: ${areas.hr}`;
    press(dialog, all);
    expect(dialog.getByRole<HTMLInputElement>('checkbox', { name: all }).checked).toBe(true);
    press(dialog, all);
    expect(await savedRights(dialog)).toMatchObject({ permissions: ['staffpay.write'] });
  });
});

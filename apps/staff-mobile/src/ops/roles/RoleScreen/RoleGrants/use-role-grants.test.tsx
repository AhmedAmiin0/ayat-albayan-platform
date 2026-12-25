import type { Permission } from '@ab/catalog';
import type { HrSwitches } from '@ab/settings';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createTestQueryClient, queryWrapper, seedPublicConfig } from '@/test/query';
import { mockApi, ROLE_ID } from '@/ops/roles/RoleScreen/tests/role-screen.testing';
import { aRole } from '@/ops/roles/testing/role.builder';
import { useRoleGrants } from './use-role-grants';

jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  useNavigation: () =>
    jest.requireActual('@/ops/roles/RoleScreen/tests/role-screen.testing').mockNavigation,
}));

const STAFF_FILE = { hr_enabled: true, hr_staff_file_enabled: true };
const STAFF_RIGHTS = ['read', 'write', 'papers', 'leave', 'health'].map((name) => `staff.${name}`);

beforeEach(() => mockApi.reset());

/** The rights of one role as its screen edits them, over the parts of HR that are on. */
async function editing(permissions: Permission[], on: Partial<HrSwitches> = {}) {
  const role = aRole().id(ROLE_ID).grants(permissions).build();
  mockApi.answer('PATCH', `/roles/${ROLE_ID}`, role);
  const client = createTestQueryClient();
  seedPublicConfig(client, on);
  const { result } = await renderHook(() => useRoleGrants({ role }), {
    wrapper: queryWrapper(client),
  });
  return result;
}
type Editing = Awaited<ReturnType<typeof editing>>;
const staffRows = (edited: Editing) =>
  edited.current.rows.map(({ id }) => id).filter((id) => /:(hr|staff)/.test(id));
const pressStaffArea = (edited: Editing) =>
  act(async () => {
    const area = edited.current.rows.find((row) => row.kind === 'area' && row.area === 'hr');
    if (area?.kind === 'area') edited.current.toggleArea(area.keys);
  });
async function savedRights(edited: Editing) {
  await act(async () => edited.current.actions.onSave());
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  return mockApi.writes()[0]?.body;
}

test('every part of HR off: no section and no right of the staff', async () => {
  expect(staffRows(await editing([]))).toEqual([]);
});

test('the staff file on: its rights are offered, those of the pay run are not', async () => {
  const rights = STAFF_RIGHTS.map((key) => `grant:${key}`);
  expect(staffRows(await editing([], STAFF_FILE))).toEqual(['area:hr', ...rights]);
});

test('a role that holds rights it does not show keeps them when it is saved', async () => {
  const edited = await editing(['staff.read', 'staffpay.write']);
  await act(async () => edited.current.toggle('students.read'));
  const permissions = ['students.read', 'staff.read', 'staffpay.write'];
  expect(await savedRights(edited)).toEqual({ permissions });
});

test('«select all» of the staff rights ticks and clears only what is shown', async () => {
  const edited = await editing(['staff.read', 'staffpay.write'], STAFF_FILE);
  await pressStaffArea(edited);
  expect(edited.current.grants).toEqual([...STAFF_RIGHTS, 'staffpay.write']);
  await pressStaffArea(edited);
  expect(await savedRights(edited)).toEqual({ permissions: ['staffpay.write'] });
});

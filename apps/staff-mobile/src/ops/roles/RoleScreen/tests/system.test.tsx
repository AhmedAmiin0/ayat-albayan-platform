import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { RoleScreen } from '@/ops/roles/RoleScreen';
import { aRole } from '@/ops/roles/testing/role.builder';
import { mockApi, ROLE_ID } from './role-screen.testing';

jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
  useLocalSearchParams: () => ({ id: jest.requireActual('./role-screen.testing').ROLE_ID }),
  useNavigation: () => jest.requireActual('./role-screen.testing').mockNavigation,
}));

const P = t.permissions.page;
const items = t.permissions.items;
const teacher = aRole().id(ROLE_ID).system('teacher').grants(['leads.read']).build();

beforeEach(() => mockApi.reset());

test('an editable system role says so; restore asks first, then shows the defaults', async () => {
  mockApi.answer('GET', '/roles', [teacher]);
  mockApi.answer('POST', `/roles/${ROLE_ID}/reset`, { ...teacher, permissions: ['leads.write'] });
  await renderWithQuery(<RoleScreen />);
  expect(await screen.findByText(P.systemEditable)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: P.reset }));
  expect(screen.getByText(P.resetConfirm)).toBeTruthy();
  expect(mockApi.writes()).toEqual([]);
  await fireEvent.press(screen.getByRole('button', { name: P.reset }));
  expect(await screen.findByText(P.resetDone)).toBeTruthy();
  expect(mockApi.writes()).toEqual([{ method: 'POST', path: `/roles/${ROLE_ID}/reset` }]);
  const write = screen.getByRole('checkbox', { name: items['leads.write'] });
  expect(write.props.accessibilityState.checked).toBe(true);
});

test('cancelling the restore sends nothing', async () => {
  mockApi.answer('GET', '/roles', [teacher]);
  await renderWithQuery(<RoleScreen />);
  await fireEvent.press(await screen.findByRole('button', { name: P.reset }));
  await fireEvent.press(screen.getByRole('button', { name: P.cancel }));
  expect(screen.queryByText(P.resetConfirm)).toBeNull();
  expect(mockApi.writes()).toEqual([]);
});

test('the system admin holds every grant: boxes are locked and nothing can be saved', async () => {
  const admin = aRole().id(ROLE_ID).system('admin').grants(['leads.read']).build();
  mockApi.answer('GET', '/roles', [admin]);
  await renderWithQuery(<RoleScreen />);
  expect(await screen.findByText(P.adminAll)).toBeTruthy();
  const box = screen.getByRole('checkbox', { name: items['leads.read'] });
  expect(box.props.accessibilityState.disabled).toBe(true);
  expect(screen.queryByRole('button', { name: P.save })).toBeNull();
  expect(screen.queryByRole('button', { name: P.reset })).toBeNull();
});

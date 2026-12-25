import { ApiError } from '@ab/client-core';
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
const custom = aRole().id(ROLE_ID).named('مشرف').grants(['leads.read']).build();

beforeEach(() => mockApi.reset());

test('ticks the held grants; a change says unsaved and Save sends only the grants', async () => {
  mockApi.answer('GET', '/roles', [custom]);
  mockApi.answer('PATCH', `/roles/${ROLE_ID}`, { ...custom, permissions: ['leads.write'] });
  await renderWithQuery(<RoleScreen />);
  const held = await screen.findByRole('checkbox', { name: items['leads.read'] });
  expect(held.props.accessibilityState.checked).toBe(true);
  expect(screen.queryByRole('button', { name: P.reset })).toBeNull();
  await fireEvent.press(held);
  await fireEvent.press(screen.getByRole('checkbox', { name: items['leads.write'] }));
  expect(screen.getByText(t.permissions.mobile.unsaved)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: P.save }));
  expect(await screen.findByText(P.saved)).toBeTruthy();
  expect(mockApi.writes()).toEqual([
    {
      method: 'PATCH',
      path: `/roles/${ROLE_ID}`,
      body: { permissions: ['leads.write'], seen: ['leads.read'] },
    },
  ]);
  expect(screen.queryByText(t.permissions.mobile.unsaved)).toBeNull();
});

test('Save waits for a change', async () => {
  mockApi.answer('GET', '/roles', [custom]);
  await renderWithQuery(<RoleScreen />);
  const save = await screen.findByRole('button', { name: P.save });
  expect(save.props.accessibilityState.disabled).toBe(true);
});

test('«select all» of an area ticks every grant of it', async () => {
  mockApi.answer('GET', '/roles', [custom]);
  await renderWithQuery(<RoleScreen />);
  const area = `${P.selectAll}: ${t.permissions.areas.people}`;
  await fireEvent.press(await screen.findByRole('checkbox', { name: area }));
  const write = screen.getByRole('checkbox', { name: items['leads.write'] });
  expect(write.props.accessibilityState.checked).toBe(true);
});

test('a refusal is said in words and the change stays', async () => {
  mockApi.answer('GET', '/roles', [custom]);
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'self_lockout' })));
  await renderWithQuery(<RoleScreen />);
  await fireEvent.press(await screen.findByRole('checkbox', { name: items['leads.write'] }));
  await fireEvent.press(screen.getByRole('button', { name: P.save }));
  expect(await screen.findByText(P.errors.self_lockout)).toBeTruthy();
  expect(screen.getByText(t.permissions.mobile.unsaved)).toBeTruthy();
});

test('a role that is gone says so', async () => {
  mockApi.answer('GET', '/roles', []);
  await renderWithQuery(<RoleScreen />);
  expect(await screen.findByText(t.permissions.mobile.notFound)).toBeTruthy();
});

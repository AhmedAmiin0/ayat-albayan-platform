import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { RolesScreen } from '@/ops/roles/RolesScreen';
import { roleSummary } from '@/ops/roles/role-text';
import { aRole } from '@/ops/roles/testing/role.builder';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true },
}));

const P = t.permissions.page;
const TEACHER_ID = '0b3c2d1e-0d0a-4c8e-9a51-2a6b0f6d9e12';
const teacher = aRole()
  .id(TEACHER_ID)
  .named('معلم')
  .system('teacher')
  .grants(['leads.read'])
  .users(4)
  .build();
const custom = aRole().build();

beforeEach(() => {
  mockApi.reset();
  jest.mocked(router.push).mockReset();
});

test('lists each role with its kind, base role and grant count; a row opens the role', async () => {
  mockApi.answer('GET', '/roles', [teacher, custom]);
  await renderWithQuery(<RolesScreen />);
  expect(screen.getByRole('header', { name: P.title })).toBeTruthy();
  expect(await screen.findByText(roleSummary(teacher))).toBeTruthy();
  expect(screen.getByText(roleSummary(custom))).toBeTruthy();
  expect(screen.getByText(t.permissions.mobile.intro)).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: /معلم/ }));
  expect(router.push).toHaveBeenCalledWith(`/more/ops/roles/${TEACHER_ID}`);
});

test('a failed read says so and retries', async () => {
  mockApi.onRead(byPath(() => Promise.reject(new Error('down'))));
  await renderWithQuery(<RolesScreen />);
  const retry = await screen.findByRole('button', { name: t.mobile.retry });
  mockApi.reset();
  mockApi.answer('GET', '/roles', [custom]);
  await fireEvent.press(retry);
  expect(await screen.findByText(roleSummary(custom))).toBeTruthy();
});

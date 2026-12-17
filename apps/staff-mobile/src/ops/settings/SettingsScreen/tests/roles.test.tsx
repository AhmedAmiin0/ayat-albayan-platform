import { fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { settings } from '@/ops/shared/fixtures';
import { SettingsScreen } from '@/ops/settings/SettingsScreen/SettingsScreen';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
}));

const signedIn = (permissions: string[]) =>
  mockApi.onRead(async ({ path }) =>
    path === '/auth/me' ? { role: 'admin', permissions } : settings,
  );

beforeEach(() => jest.clearAllMocks());

test('with roles.manage, «الأدوار والصلاحيات» opens the roles list', async () => {
  signedIn(['settings.read', 'roles.manage']);
  await renderWithQuery(<SettingsScreen />, createTestQueryClient({ meFromApi: true }));
  const row = await screen.findByRole('button', { name: t.permissions.page.title });
  await fireEvent.press(row);
  expect(router.push).toHaveBeenCalledWith('/more/ops/roles');
});

test('without roles.manage the row is not there', async () => {
  signedIn(['settings.read']);
  await renderWithQuery(<SettingsScreen />, createTestQueryClient({ meFromApi: true }));
  await screen.findByRole('button', { name: t.mobileValues.title });
  expect(screen.queryByRole('button', { name: t.permissions.page.title })).toBeNull();
});

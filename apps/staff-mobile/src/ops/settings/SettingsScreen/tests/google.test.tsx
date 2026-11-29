import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { googleLive } from '@/ops/google-sync/google-status.fixtures';
import { GoogleSyncScreen } from '@/ops/google-sync/GoogleSyncScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
}));

const answer = (permissions: string[]) => (path: string) =>
  Promise.resolve(path === '/auth/me' ? { role: 'admin', permissions } : googleLive);

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
});

test('«مزامنة Google» with settings.read shows the read-only card, unchanged', async () => {
  mockApi.onRead(byPath(answer(['settings.read'])));
  await renderWithQuery(<GoogleSyncScreen />, createTestQueryClient({ meFromApi: true }));
  // The card waits for /auth/me, then its status: give a loaded runner time.
  expect(
    await screen.findByText(t.googleSync.connection.status.connected, {}, { timeout: 5000 }),
  ).toBeTruthy();
  expect(screen.getAllByRole('header', { name: t.googleSync.mobile.title }).length).toBeGreaterThan(
    0,
  );
});

test('without settings.read: no card and no Google request', async () => {
  mockApi.onRead(byPath(answer(['lessons.read'])));
  await renderWithQuery(<GoogleSyncScreen />, createTestQueryClient({ meFromApi: true }));
  await screen.findByRole('header', { name: t.googleSync.mobile.title });
  expect(screen.queryByText(t.googleSync.connection.status.connected)).toBeNull();
  expect(mockApi.reads()).not.toContainEqual({ method: 'GET', path: '/admin/google/status' });
});

import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { catalogue } from '@/ops/shared/fixtures';
import { NotificationCatalogue } from '@/ops/settings/NotificationCatalogue';
import { answer, catalogueV2, MANAGER, READER, withUnknownBlocker } from './testing/rules-fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const c = t.notificationCatalogue;
const r = t.mobileNotificationRules;

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
});

test('without notifications.manage the v2 list is read-only, as before', async () => {
  mockApi.onRead(byPath(answer(catalogueV2, READER)));
  await renderWithQuery(<NotificationCatalogue />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(c.entries.report_ready.name)).toBeTruthy();
  expect(screen.queryAllByRole('switch')).toHaveLength(0);
  expect(screen.queryByText(r.locked)).toBeNull();
  expect(screen.getByText(r.readOnlyIntro)).toBeTruthy();
  expect(screen.getByText(r.title)).toBeTruthy();
  expect(screen.queryByText(new RegExp(c.readOnly))).toBeNull();
});

test('a v1 answer (no rule) renders read-only even for a manager', async () => {
  mockApi.onRead(byPath(answer(catalogue, MANAGER)));
  await renderWithQuery(<NotificationCatalogue />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(c.entries.report_ready.name)).toBeTruthy();
  expect(screen.queryAllByRole('switch')).toHaveLength(0);
  expect(screen.queryByText(r.locked)).toBeNull();
  // The v1 facts keep the blocker in words.
  expect(screen.getAllByText(new RegExp(c.blockers.auto_off)).length).toBeGreaterThan(0);
});

test('a row held by the classroom says why, and «معتمد جزئيًا» on its own line', async () => {
  mockApi.onRead(byPath(answer(catalogueV2, MANAGER)));
  await renderWithQuery(<NotificationCatalogue />, createTestQueryClient({ meFromApi: true }));
  await screen.findByText(c.entries.lesson_join_link.name);
  expect(screen.getByText(r.heldNow.replace('{reason}', r.blockers.classroom_off))).toBeTruthy();
  expect(screen.getByText(r.partial)).toBeTruthy();
  expect(
    screen.getAllByText(r.heldNow.replace('{reason}', r.blockers.auto_off)).length,
  ).toBeGreaterThan(0);
});

test('a blocker this build does not know renders no reason and nothing breaks', async () => {
  mockApi.onRead(byPath(answer(withUnknownBlocker, MANAGER)));
  await renderWithQuery(<NotificationCatalogue />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(c.entries.renewal_due.name)).toBeTruthy();
  expect(screen.queryByText(/future_reason|undefined/)).toBeNull();
  expect(
    screen.getByRole('switch', {
      name: r.switchLabel.replace('{name}', c.entries.renewal_due.name),
    }),
  ).toBeTruthy();
});

test('a key this build does not know is left out', async () => {
  const extra = { ...catalogueV2.entries[0], key: 'future_key' };
  mockApi.onRead(
    byPath(
      answer(
        {
          ...catalogueV2,
          entries: [...catalogueV2.entries, extra],
        } as unknown as typeof catalogueV2,
        MANAGER,
      ),
    ),
  );
  await renderWithQuery(<NotificationCatalogue />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(c.entries.report_ready.name)).toBeTruthy();
  expect(screen.queryByText('future_key')).toBeNull();
});

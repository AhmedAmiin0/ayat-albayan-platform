import type { IntegrationConfigItem } from '@ab/catalog';
import { SETTING_DEFAULTS } from '@ab/settings';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { t, ltr } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { LineDrivers } from './LineDrivers';
import { mockCall } from '@ab/testing/mock-call';

// docs/19: each line's driver on the phone, saved like the web (PUT /settings/integrations, audited there).

const mockApi = mockCall();
let mockPermissions = ['settings.read', 'settings.write'];
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const h = t.communicationsHub;
const item = (
  key: IntegrationConfigItem['key'],
  over: Partial<IntegrationConfigItem> = {},
): IntegrationConfigItem => ({
  key,
  group: 'wa_notifications',
  secret: false,
  value: null,
  set: false,
  source: 'unset',
  updated_at: null,
  ...over,
});
const ITEMS = [
  item('WA_PROVIDER', { value: 'meta', set: true, source: 'db' }),
  item('WA_CHAT_PROVIDER'),
  item('WACRM_API_BASE', { set: true }),
  item('WACRM_API_KEY', { secret: true }),
];

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
  mockPermissions = ['settings.read', 'settings.write'];
  mockApi.onRead(async ({ path }) =>
    path === '/auth/me' ? { permissions: mockPermissions } : ITEMS,
  );
});

const pick = async (line: string, label: string) =>
  fireEvent.press(within(screen.getByTestId(`driver-${line}`)).getByRole('radio', { name: label }));

test('picking «نظام CRM» saves nothing yet: it names what the CRM lacks and asks first; cancel keeps meta', async () => {
  await renderWithQuery(<LineDrivers />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(h.driverTitle)).toBeTruthy();
  await pick('notifications', t.integrations.options.crm);
  expect(
    screen.getByText(h.driverConfirm.replace('{driver}', t.integrations.options.crm)),
  ).toBeTruthy();
  expect(screen.getByText(ltr('WACRM_API_KEY'))).toBeTruthy();
  expect(screen.queryByText(ltr('WACRM_API_BASE'))).toBeNull();
  expect(mockApi.writes()).toHaveLength(0);
  await fireEvent.press(screen.getByRole('button', { name: t.common.cancel }));
  expect(
    screen.queryByText(h.driverConfirm.replace('{driver}', t.integrations.options.crm)),
  ).toBeNull();
  expect(mockApi.writes()).toHaveLength(0);
});

test("the confirm saves only that line's key, like the web", async () => {
  mockApi.onWrite(() => ITEMS.map((i) => (i.key === 'WA_PROVIDER' ? { ...i, value: 'crm' } : i)));
  await renderWithQuery(<LineDrivers />, createTestQueryClient({ meFromApi: true }));
  await screen.findByText(h.driverTitle);
  await pick('notifications', t.integrations.options.crm);
  await fireEvent.press(screen.getByRole('button', { name: h.driverConfirmYes }));
  await waitFor(() =>
    expect(mockApi.writes()).toContainEqual({
      method: 'PUT',
      path: '/settings/integrations',
      body: { values: { WA_PROVIDER: 'crm' } },
    }),
  );
  const saved = h.driverSaved
    .replace('{line}', t.enums.waLine.notifications)
    .replace('{driver}', t.integrations.options.crm);
  expect(await screen.findByText(saved)).toBeTruthy();
});

test('without settings.write the choice is shown, not offered', async () => {
  mockPermissions = ['settings.read'];
  await renderWithQuery(<LineDrivers />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(h.driverReadOnly)).toBeTruthy();
  await pick('chat', t.integrations.options.kapso);
  expect(screen.queryByText(h.driverConfirmYes)).toBeNull();
});

test("module mode (comms_source = module): each number's provider sends, so a note and no switch", async () => {
  mockApi.onRead(async ({ path }) => {
    if (path === '/auth/me') return { permissions: mockPermissions };
    return path === '/settings' ? { ...SETTING_DEFAULTS, comms_source: 'module' } : ITEMS;
  });
  await renderWithQuery(<LineDrivers />, createTestQueryClient({ meFromApi: true }));
  expect(await screen.findByText(h.driverModule)).toBeTruthy();
  expect(screen.queryByTestId('driver-notifications')).toBeNull();
});

test("one save at a time: while a line saves, the other line's choices wait", async () => {
  mockApi.onWrite(() => new Promise(() => undefined));
  await renderWithQuery(<LineDrivers />, createTestQueryClient({ meFromApi: true }));
  await screen.findByText(h.driverTitle);
  await pick('notifications', t.integrations.options.crm);
  await fireEvent.press(screen.getByRole('button', { name: h.driverConfirmYes }));
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  // The pending save has rendered (the confirm reads «saving»), then the other line is tried.
  expect(await screen.findByText(t.common.saving)).toBeTruthy();
  await pick('chat', t.integrations.options.kapso);
  expect(
    within(screen.getByTestId('driver-chat')).queryByText(
      h.driverConfirm.replace('{driver}', t.integrations.options.kapso),
    ),
  ).toBeNull();
});

test('an unreadable list (no settings.read): nothing shown', async () => {
  mockApi.onRead(async ({ path }) => {
    if (path === '/auth/me') return { permissions: [] };
    throw new Error('403');
  });
  await renderWithQuery(<LineDrivers />, createTestQueryClient({ meFromApi: true }));
  await waitFor(() =>
    expect(mockApi.reads()).toContainEqual(
      expect.objectContaining({ method: 'GET', path: '/settings/integrations' }),
    ),
  );
  expect(screen.queryByText(h.driverTitle)).toBeNull();
});

test('a failed save says so and keeps the confirm, to try again', async () => {
  mockApi.onWrite(() => Promise.reject(new Error('500')));
  await renderWithQuery(<LineDrivers />, createTestQueryClient({ meFromApi: true }));
  await screen.findByText(h.driverTitle);
  await pick('chat', t.integrations.options.kapso);
  await fireEvent.press(screen.getByRole('button', { name: h.driverConfirmYes }));
  expect(await screen.findByText(h.driverFailed)).toBeTruthy();
  expect(screen.getByRole('button', { name: h.driverConfirmYes })).toBeTruthy();
  expect(mockApi.writes()).toContainEqual({
    method: 'PUT',
    path: '/settings/integrations',
    body: { values: { WA_CHAT_PROVIDER: 'kapso' } },
  });
});

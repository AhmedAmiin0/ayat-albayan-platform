import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { catalogue as mockCatalogue, settings as mockSettings } from '@/ops/shared/fixtures';
import { numbersAnswer as mockNumbersAnswer } from '@/ops/numbers/numbers-fixtures';
import { CommunicationsScreen } from '@/ops/settings/CommunicationsScreen';
import { SettingsScreen } from '@/ops/settings/SettingsScreen/SettingsScreen';
import { ValuesScreen } from '@/ops/values/screens/ValuesScreen';
import { byPath, mockCall } from '@ab/testing/mock-call';

jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
function mockAnswer(p: string) {
  return mockNumbersAnswer(p) ?? (p === '/admin/notifications' ? mockCatalogue : mockSettings);
}
const mockApi = mockCall();
mockApi.onRead(byPath(async (p: string) => mockAnswer(p)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { back: jest.fn(), canGoBack: () => true, push: jest.fn() } }));

test('English: the list comes from en.json', async () => {
  expect(t).toEqual(en);
  await renderWithQuery(<SettingsScreen />);
  expect(screen.getByRole('header', { name: en.settingsHub.title })).toBeTruthy();
  expect(screen.getByRole('button', { name: en.mobileValues.title })).toBeTruthy();
  expect(screen.getByText(en.mobileValues.integrationsNote)).toBeTruthy();
});

test('English: «Values» table and sheet', async () => {
  await renderWithQuery(<ValuesScreen />);
  expect(await screen.findByText(en.settings.bookingHorizonWeeks)).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: new RegExp(en.settings.sections.accounts) }));
  await fireEvent.press(await screen.findByRole('button', { name: new RegExp(en.settings.reportingCurrency) }));
  expect(screen.getByRole('radio', { name: 'SAR' })).toBeTruthy();
  expect(screen.getByRole('button', { name: en.config.custom.save })).toBeTruthy();
});

test('English: «Communications» keeps the read-only send state and the catalogue', async () => {
  await renderWithQuery(<CommunicationsScreen />);
  expect(await screen.findByText(`${en.mobileAdmin.settings.readOnlyNote} ${en.communicationsHub.webOnly}`)).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: en.settingsValues.groups.notifications }));
  expect(await screen.findByText(en.notificationCatalogue.entries.report_ready.name)).toBeTruthy();
});

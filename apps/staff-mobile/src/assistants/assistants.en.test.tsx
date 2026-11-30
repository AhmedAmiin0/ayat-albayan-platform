import en from '@ab/shared/i18n/en.json';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { AssistantsScreen } from './screens/AssistantsScreen';
import { ALL, ASSISTANT, routes, statement, termsRowOf } from './api/fixtures';
import { byPath, mockCall } from '@ab/testing/mock-call';

jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
const mockApiFetch = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((path) => mockApiFetch(path)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));

test('an English run reads en.json: title, tabs, terms and the statement actions', async () => {
  expect(t).toEqual(en);
  mockApiFetch.mockImplementation(
    routes(ALL, {
      '/assistant-pay/terms': [termsRowOf(ASSISTANT)],
      '/assistant-pay/statements': [statement()],
    }),
  );
  await renderWithQuery(<AssistantsScreen />);
  expect(screen.getByRole('header', { name: en.assistants.title })).toBeTruthy();
  expect(
    await screen.findByText(new RegExp(en.assistants.commissionPercent.replace('{value}', '10'))),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: en.assistants.tabs.statements }));
  expect(await screen.findByRole('button', { name: en.payouts.approve })).toBeTruthy();
  expect(screen.getAllByText(en.enums.payoutStatus.draft)).toHaveLength(2); // the status pill and the chip
});

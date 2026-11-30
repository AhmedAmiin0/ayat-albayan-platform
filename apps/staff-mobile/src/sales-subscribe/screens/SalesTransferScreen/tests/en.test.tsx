import { mockCall } from '@ab/testing/mock-call';
import en from '@ab/shared/i18n/en.json';
import { screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { familyOf, kid, openSub } from '@/sales-subscribe/testing/fixtures';
import { SalesTransferScreen } from '@/sales-subscribe/screens/SalesTransferScreen/SalesTransferScreen';

jest.mock('react-native/Libraries/ReactNative/I18nManager', () => {
  const actual = jest.requireActual('react-native/Libraries/ReactNative/I18nManager').default;
  const getConstants = () => ({ ...actual.getConstants(), isRTL: false });
  return { __esModule: true, default: { ...actual, isRTL: false, getConstants } };
});
const mockApi = mockCall();
mockApi.onRead(async () => familyOf(kid({ open: [openSub()] })));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));
jest.mock('expo-image-picker', () => ({}));

test('an English run: the transfer screen reads en.json', async () => {
  expect(t).toEqual(en);
  await renderWithQuery(<SalesTransferScreen />);
  expect(await screen.findByRole('header', { name: en.salesMoney.stepTransfer })).toBeTruthy();
  expect(await screen.findByRole('button', { name: en.salesMoney.receiptFromChat })).toBeTruthy();
  expect(screen.getByRole('button', { name: en.salesMoney.receiptCamera })).toBeTruthy();
  expect(screen.getByRole('button', { name: en.salesMoney.saveTransfer })).toBeTruthy();
  expect(screen.getByLabelText(en.salesMoney.note)).toBeTruthy();
});

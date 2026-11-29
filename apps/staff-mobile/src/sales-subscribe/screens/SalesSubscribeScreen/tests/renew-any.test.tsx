import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { courseView } from '@/sales-course/testing/fixtures';
import { renderWithQuery } from '@/test/query';
import { familyOf, KID, kid, openSub, PHONE, salesQuote } from '@/sales-subscribe/testing/fixtures';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

// sales.renew_any (docs/16 row 38): renewal for a child not hers.
const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.answer('GET', '/sales/subscriptions/teachers', []);
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  apiFetch: (mockPath: string) => mockApiFetch(mockPath),
  apiSend: (...mockArgs: unknown[]) => mockApiSend(...mockArgs),
  call: (request: unknown) => mockApi.call(request),
}));
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canGoBack: () => true,
    replace: (h: unknown) => mockReplace(h),
    push: jest.fn(),
  },
  useLocalSearchParams: () => ({ ...mockParams }),
}));

const mockParams = { phone: PHONE, studentId: KID, renew: '1' };
const sent = (path: string) => mockApiSend.mock.calls.filter((c: unknown[]) => c[1] === path);

beforeEach(() => {
  jest.clearAllMocks();
  const family = familyOf(kid({ mine: false, renew_due: true }));
  mockApiFetch.mockImplementation(async (path: string) =>
    path.startsWith('/sales/booking/course') ? courseView() : family,
  );
  mockApiSend.mockImplementation(async (_m: string, path: string) => (path === '/sales/subscriptions/quote' ? salesQuote : openSub()));
});

test('the quote and the package carry the chat phone; «أيام الحلقات»; saved → its weekly days', async () => {
  await renderWithQuery(<SalesSubscribeScreen />);
  await waitFor(() => expect(sent('/sales/subscriptions/quote').at(-1)?.[2]).toMatchObject({ studentId: KID, phone: PHONE }));
  expect(await screen.findByRole('button', { name: t.booking.courseDays })).toBeTruthy();
  await fireEvent.press(await screen.findByRole('button', { name: t.salesMoney.saveSubscription }));
  await waitFor(() => expect(sent('/sales/subscriptions')[0]?.[2]).toMatchObject({ studentId: KID, phone: PHONE }));
  const course = { pathname: '/inbox/sales-course', params: { studentId: KID, phone: PHONE, subscriptionId: openSub().id } };
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith(course));
});

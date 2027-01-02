import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { salesKeys } from '@/core/lib/keys';
import { familyOf, KID, kid, PHONE, salesQuote, soldSub } from '@/sales-subscribe/testing/fixtures';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';
import { renderWithQuery } from '@/test/query';

// The save and the re-read after it fail together: an error page in place of the form would lose
// its clientRequestId, and a second press would make a second package.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: (h: unknown) => mockReplace(h) },
  useLocalSearchParams: () => ({ phone: '+966501112223', tz: 'Asia/Riyadh' }),
}));

const m = t.salesMoney;
const line = { up: true };
const overTheLine = <T,>(answer: T): T => {
  if (!line.up) throw new TypeError('Network request failed');
  return answer;
};
const posts = () => mockApi.writes().filter((w) => w.path === '/sales/subscriptions');
const save = async () =>
  fireEvent.press(await screen.findByRole('button', { name: m.saveSubscription, disabled: false }));

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
  line.up = true;
  mockApi.answer('GET', '/sales/subscriptions/teachers', []);
  mockApi.onRead(() => overTheLine(familyOf(kid())));
  mockApi.onWrite(({ path, body }) =>
    overTheLine(path === '/sales/subscriptions/quote' ? salesQuote : soldSub(body)),
  );
});

test('the line drops during the save: the form stays with its reason, the second press sends the same id', async () => {
  const { client } = await renderWithQuery(<SalesSubscribeScreen />);
  await screen.findByRole('button', { name: m.saveSubscription, disabled: false });
  line.up = false;
  await save();
  await waitFor(() => expect(client.getQueryState(salesKeys.family(PHONE))?.status).toBe('error'));
  expect(await screen.findByText(t.subscriptions.mobile.offline)).toBeTruthy();
  line.up = true;
  await save();
  await waitFor(() => expect(mockReplace).toHaveBeenCalled());
  const [first, second] = posts().map((w) => w.body);
  expect(first).toMatchObject({ studentId: KID });
  expect(second).toEqual(first);
});

test('no line on the first look: the error page, and its button reads again', async () => {
  line.up = false;
  await renderWithQuery(<SalesSubscribeScreen />);
  const again = await screen.findByRole('button', { name: t.mobile.retry });
  line.up = true;
  await fireEvent.press(again);
  expect(await screen.findByRole('button', { name: m.saveSubscription })).toBeTruthy();
});

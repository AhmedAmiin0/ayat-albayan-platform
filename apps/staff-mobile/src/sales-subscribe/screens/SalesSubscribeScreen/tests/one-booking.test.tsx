import { fireEvent, screen } from '@testing-library/react-native';
import type { SalesFamilyStudent, SalesMoneySubscriptionView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { SalesSubscribeScreen } from '@/sales-subscribe/screens/SalesSubscribeScreen/SalesSubscribeScreen';
import { familyOf, KID, KID2, kid, openSub, salesQuote } from '@/sales-subscribe/testing/fixtures';
import {
  bookingServer,
  ONE_BOOKING,
  ONE_PACKAGE,
  openFilled,
  type PackageForm,
} from '@/test/one-booking';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockReplace = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: (h: unknown) => mockReplace(h) },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

const hour = { name: t.pricing.durations['60'] };

const brother = kid({ id: KID2, code: 'AB-0202', name: 'سالم' });

/** An hour's package for the sister, who has the family's packages. */
const newPackage = (...siblings: SalesFamilyStudent[]): PackageForm => {
  const made: SalesMoneySubscriptionView[] = [];
  return {
    server: bookingServer(mockApi, {
      path: '/sales/subscriptions',
      book: () => {
        const sub = openSub({ id: `sub-${made.length + 1}`, duration: 60 });
        made.push(sub);
        return sub;
      },
      read: ({ path }, booked) =>
        path === '/sales/subscriptions/teachers'
          ? []
          : familyOf(kid({ open: [...booked] }), ...siblings),
      others: () => salesQuote,
    }),
    ui: () => <SalesSubscribeScreen />,
    words: { save: t.salesMoney.saveSubscription, saving: t.salesMoney.saving },
    fill: async () => fireEvent.press(await screen.findByRole('radio', hour)),
    filled: () => expect(screen.getByRole('radio', hour)).toBeChecked(),
    told: () => {
      const { id } = made.findLast((sub) => sub.status !== 'cancelled') ?? openSub();
      const course = expect.objectContaining({ studentId: KID, subscriptionId: id });
      expect(mockReplace.mock.calls).toEqual([[expect.objectContaining({ params: course })]]);
    },
    otherPrice: async () =>
      fireEvent.press(await screen.findByRole('radio', { name: t.pricing.durations['30'] })),
    cancelled: () => made.forEach((sub) => Object.assign(sub, { status: 'cancelled' })),
  };
};

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.reset();
});

test.each(Object.entries(ONE_BOOKING))('%s', (_case, run) => run(newPackage()));
test.each(Object.entries(ONE_PACKAGE))('%s', (_case, run) => run(newPackage()));

test('the sibling waits until the save has its answer', async () => {
  const form = newPackage(brother);
  const ofBrother = { name: /سالم/ };
  const pickAndFill = async () => {
    await fireEvent.press(await screen.findByRole('radio', { name: /ريم/ }));
    await form.fill();
  };
  const at = await openFilled({ ...form, fill: pickAndFill }, 'held');
  expect(screen.getByRole('radio', ofBrother)).toBeEnabled();
  await at.press();
  expect(await screen.findByRole('button', { name: form.words.saving })).toBeDisabled();
  expect(screen.getByRole('radio', ofBrother)).toBeDisabled();
});

test('opened again when the list shows the lost package: a save of its own, for the API to refuse', async () => {
  const form = newPackage();
  const at = await openFilled(form, 'lost');
  await at.press();
  await at.settled();
  const again = await at.reopen();
  await again.fill();
  form.server.next('refused');
  await again.press();
  await again.settled();
  const [lost, anew] = form.server.ids();
  expect(anew).toBeDefined();
  expect(anew).not.toBe(lost);
  expect(form.server.bookings()).toBe(1);
});

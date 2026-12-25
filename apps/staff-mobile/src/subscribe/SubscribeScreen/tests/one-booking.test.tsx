import type { SubscriptionView } from '@ab/money';
import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { profile, quote, saved } from '@/subscribe/fixtures';
import { SubscribeScreen } from '@/subscribe/SubscribeScreen/SubscribeScreen';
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
const mockParams: { current: Record<string, string> } = { current: {} };
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, replace: jest.fn() },
  useLocalSearchParams: () => mockParams.current,
}));

const hour = { name: t.pricing.durations['60'] };

/** An hour's package for the student the screen is opened for. */
const newPackage = (): PackageForm => {
  const made: SubscriptionView[] = [];
  return {
    server: bookingServer(mockApi, {
      path: '/subscriptions',
      book: () => {
        const sub = saved(`sub-${made.length + 1}`);
        made.push(sub);
        return sub;
      },
      read: () => profile,
      others: () => quote,
    }),
    ui: () => <SubscribeScreen />,
    words: { save: t.inbox.subscription.make, saving: t.common.saving },
    fill: async () => fireEvent.press(await screen.findByRole('radio', hour)),
    filled: () => expect(screen.getByRole('radio', hour)).toBeChecked(),
    told: () => expect(screen.getByText(t.subscriptions.saved)).toBeTruthy(),
    otherPrice: async () =>
      fireEvent.press(await screen.findByRole('radio', { name: t.pricing.durations['30'] })),
    cancelled: () => made.forEach((sub) => Object.assign(sub, { status: 'cancelled' })),
  };
};

beforeEach(() => mockApi.reset());

describe.each([
  ['a new package', { studentId: profile.id }],
  ['a renewal', { studentId: profile.id, renew: '1' }],
])('%s', (_kind, params) => {
  beforeEach(() => {
    mockParams.current = params;
  });
  test.each(Object.entries(ONE_BOOKING))('%s', (_case, run) => run(newPackage()));
  test.each(Object.entries(ONE_PACKAGE))('%s', (_case, run) => run(newPackage()));

  test('the sibling waits until the save has its answer', async () => {
    const form = newPackage();
    const at = await openFilled(form, 'held');
    const sibling = { name: 'سارة' };
    expect(screen.getByRole('radio', sibling)).toBeEnabled();
    await at.press();
    expect(await screen.findByRole('button', { name: form.words.saving })).toBeDisabled();
    expect(screen.getByRole('radio', sibling)).toBeDisabled();
    await form.server.answer();
    expect(await screen.findByText(t.subscriptions.saved)).toBeTruthy();
    expect(screen.getByRole('radio', sibling)).toBeEnabled();
  });
});

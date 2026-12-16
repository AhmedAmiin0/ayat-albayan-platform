import type { StudentStatus } from '@ab/catalog';
import { quote, PRICE_TABLE_V1 } from '@ab/money';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { balanceOf, subscription } from '@/payments/fixtures';
import { renderWithQuery } from '@/test/query';
import { StudentScreen } from '@/students/screens/StudentScreen/StudentScreen';
import { profile } from '@/students/shared/test-data';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: (mockHref: unknown) => mockPush(mockHref),
    back: jest.fn(),
    canGoBack: () => true,
  },
  useLocalSearchParams: () => ({ id: 's1' }),
}));

function serve(status: StudentStatus, balance?: unknown) {
  mockApi.onRead(async ({ path }) => {
    if (path === '/students/s1') return { ...profile, status };
    if (path === '/students/s1/balance' && balance) return balance;
    throw new ApiError(404);
  });
}
const renew = () => screen.queryByRole('button', { name: t.students.renew });

beforeEach(() => {
  mockApi.reset('read');
  mockPush.mockReset();
});

test.each(['pending_renewal', 'expired'] as const)(
  '%s: «جدّد الاشتراك» opens the subscribe screen prefilled from the last package',
  async (status) => {
    const source = {
      ...quote({
        table: PRICE_TABLE_V1,
        count: 14,
        duration: 60,
        country: 'AE',
        students: 1,
        discount: 10,
      }),
      fx: null,
    };
    serve(
      status,
      balanceOf(
        subscription({ package: null, duration: 60, lessons_total: 14, price_source: source }),
      ),
    );
    await renderWithQuery(<StudentScreen />);
    await screen.findByRole('header', { name: 'هدى' });
    await waitFor(() =>
      expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/students/s1/balance' }),
    );
    await screen.findByText(t.subscriptions.balance);
    await fireEvent.press(await screen.findByRole('button', { name: t.students.renew }));
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/students/subscribe',
      params: {
        studentId: 's1',
        renew: '1',
        plan: 'custom',
        count: '14',
        minutes: '60',
        discount: '10',
        country: 'AE',
      },
    });
  },
);

test('hidden until the last package loads, so it never opens on the defaults', async () => {
  mockApi.onRead(async ({ path }) =>
    path === '/students/s1' ? { ...profile, status: 'expired' } : new Promise(() => undefined),
  );
  await renderWithQuery(<StudentScreen />);
  await screen.findByRole('header', { name: 'هدى' });
  expect(renew()).toBeNull();
});

// The admin renews ANY time; the start day is picked on the subscribe screen.
test.each(['new', 'trial', 'pending_subscription', 'active', 'paused', 'churned'] as const)(
  '%s with a package: «جدّد الاشتراك»',
  async (status) => {
    serve(status, balanceOf(subscription()));
    await renderWithQuery(<StudentScreen />);
    await screen.findByRole('header', { name: 'هدى' });
    expect(await screen.findByRole('button', { name: t.students.renew })).toBeTruthy();
  },
);

test('no package at all and not package-ended: no «جدّد الاشتراك»', async () => {
  serve('active', balanceOf());
  await renderWithQuery(<StudentScreen />);
  await screen.findByRole('header', { name: 'هدى' });
  await screen.findByText(t.subscriptions.balance);
  expect(renew()).toBeNull();
});

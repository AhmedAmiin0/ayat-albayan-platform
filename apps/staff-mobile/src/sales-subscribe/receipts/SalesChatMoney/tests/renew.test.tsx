import { fireEvent, screen, within } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import {
  familyOf,
  familyThread,
  KID,
  KID2,
  kid,
  openSub,
  PHONE,
} from '@/sales-subscribe/testing/fixtures';
import { SalesChatMoney } from '@/sales-subscribe/receipts/SalesChatMoney/SalesChatMoney';
import { mockCall } from '@ab/testing/mock-call';

// The renewal button: one per family, whichever children are due.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockPush = jest.fn();
jest.mock('expo-router', () => ({ router: { push: (h: unknown) => mockPush(h) } }));

const m = t.salesMoney;

function serve(family: unknown, permissions = ['self.sales', 'self.sales_money']) {
  mockApi.onRead(async ({ path }) => (path === '/auth/me' ? { permissions } : family));
}

beforeEach(() => {
  jest.clearAllMocks();
  mockApi.clear();
});

test.each(['pending_renewal', 'expired', 'active'] as const)(
  'her %s student due: «جدّد الاشتراك» opens the renewal on that child',
  async (status) => {
    serve(familyOf(kid({ status, renew_due: true })));
    await renderWithQuery(
      <SalesChatMoney thread={familyThread} />,
      createTestQueryClient({ meFromApi: true }),
    );
    await fireEvent.press(await screen.findByRole('button', { name: t.students.renew }));
    expect(mockPush).toHaveBeenLastCalledWith({
      pathname: '/inbox/sales-subscribe',
      params: { phone: PHONE, studentId: KID, renew: '1', tz: 'Asia/Riyadh' },
    });
  },
);

test('several due: ONE «جدّد الاشتراك» with no child named and no «اشتراك جديد»; the child is picked inside', async () => {
  serve(
    familyOf(
      kid({ status: 'expired', renew_due: true, open: [openSub()] }),
      kid({ id: KID2, name: 'سلمى', renew_due: true }),
      kid({ id: 'k3', name: 'هند' }),
    ),
  );
  await renderWithQuery(
    <SalesChatMoney thread={familyThread} />,
    createTestQueryClient({ meFromApi: true }),
  );
  await screen.findByRole('button', { name: t.students.renew });
  const labels = screen
    .getAllByRole('button')
    .map((b) => String(within(b).getByText(/.+/).props.children));
  expect(labels).toEqual([t.students.renew, m.recordTransfer]);
  expect(labels.some((l) => l.includes(' — '))).toBe(false);
  await fireEvent.press(screen.getByRole('button', { name: t.students.renew }));
  expect(mockPush).toHaveBeenLastCalledWith({
    pathname: '/inbox/sales-subscribe',
    params: { phone: PHONE, renew: '1', tz: 'Asia/Riyadh' },
  });
});

test('one due among several children: still no name, that child preselected', async () => {
  serve(familyOf(kid(), kid({ id: KID2, name: 'سلمى', renew_due: true })));
  await renderWithQuery(
    <SalesChatMoney thread={familyThread} />,
    createTestQueryClient({ meFromApi: true }),
  );
  await fireEvent.press(await screen.findByRole('button', { name: t.students.renew }));
  expect(mockPush).toHaveBeenLastCalledWith({
    pathname: '/inbox/sales-subscribe',
    params: { phone: PHONE, studentId: KID2, renew: '1', tz: 'Asia/Riyadh' },
  });
  expect(screen.queryByRole('button', { name: m.newSubscription })).toBeNull();
});

test.each([
  'new',
  'trial',
  'pending_subscription',
  'active',
  'paused',
  'churned',
  'expired',
] as const)('her %s student, not due: no «جدّد الاشتراك»', async (status) => {
  serve(familyOf(kid({ status })));
  await renderWithQuery(
    <SalesChatMoney thread={familyThread} />,
    createTestQueryClient({ meFromApi: true }),
  );
  expect(await screen.findByRole('button', { name: m.newSubscription })).toBeTruthy();
  expect(screen.queryByRole('button', { name: t.students.renew })).toBeNull();
});

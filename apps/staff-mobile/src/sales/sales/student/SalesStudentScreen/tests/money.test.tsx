import type { SalesFamilyStudent } from '@ab/shared';
import { salesOwedPackage } from '@ab/shared/testing';
import { DEFAULT_RENEWAL_PRICING } from '@ab/money';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { TreeBaseProvider } from '@/core/nav/tree-base';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { details } from '@/sales/sales/student/fixtures';
import { SalesStudentScreen } from '@/sales/sales/student/SalesStudentScreen/SalesStudentScreen';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ id: 'st1' }),
}));

const PHONE = '+201001112223';
const FAMILY = `/sales/money/family?phone=${encodeURIComponent(PHONE)}`;
const m = t.sales.money;
const REF = { id: 'st1', code: 'AB-0183', name: 'يوسف أحمد' };
const kid = (over: Partial<SalesFamilyStudent>): SalesFamilyStudent => ({
  id: 'st1',
  code: 'AB-0183',
  name: 'يوسف أحمد',
  status: 'active',
  open: [],
  renew_due: false,
  renewal: DEFAULT_RENEWAL_PRICING,
  teacher_id: null,
  ...over,
});

function serve(student: SalesFamilyStudent, permissions = ['self.sales', 'self.sales_money']) {
  mockApi.onRead(async ({ path }) =>
    path === '/auth/me' ? { permissions } : path === FAMILY ? { students: [student] } : details(),
  );
}

const open = () =>
  renderWithQuery(
    <TreeBaseProvider value="/sales">
      <SalesStudentScreen />
    </TreeBaseProvider>,
    createTestQueryClient({ meFromApi: true }),
  );

beforeEach(() => {
  mockApi.reset('read');
  jest.mocked(router.push).mockClear();
});

test('an owed package: ONE primary «تسجيل تحويل» opening the transfer screen on that package', async () => {
  serve(kid({ open: [salesOwedPackage({ id: 'sub2', student: REF })], renew_due: true }));
  await open();
  await fireEvent.press(
    await screen.findByRole('button', { name: m.transferFor.replace('{name}', 'يوسف أحمد') }),
  );
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/sales/inbox/sales-transfer',
    params: { phone: PHONE, subscriptionId: 'sub2' },
  });
  expect(
    screen.queryByRole('button', { name: m.renewFor.replace('{name}', 'يوسف أحمد') }),
  ).toBeNull();
});

test('nothing owed, renewal due: «تجديد» opening the subscribe screen with the child and renew', async () => {
  serve(kid({ renew_due: true }));
  await open();
  await fireEvent.press(
    await screen.findByRole('button', { name: m.renewFor.replace('{name}', 'يوسف أحمد') }),
  );
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/sales/inbox/sales-subscribe',
    params: { phone: PHONE, studentId: 'st1', renew: '1' },
  });
});

test('nothing owed or due: no money action', async () => {
  serve(kid({}));
  const { client } = await open();
  // The family has answered (not just been asked): the hidden action is the picker's call.
  await waitFor(() =>
    expect(client.getQueryData(['sales', 'money', 'family', PHONE])).toBeDefined(),
  );
  expect(screen.queryByText(m.transfer)).toBeNull();
  expect(screen.queryByText(m.renew)).toBeNull();
});

test('without self.sales_money the family is never read and nothing shows', async () => {
  serve(kid({ renew_due: true }), ['self.sales']);
  await open();
  expect(await screen.findByRole('header', { name: 'يوسف أحمد' })).toBeTruthy();
  await waitFor(() => expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/auth/me' }));
  expect(mockApi.reads()).not.toContainEqual({ method: 'GET', path: FAMILY });
  expect(screen.queryByText(m.renew)).toBeNull();
});

// sales.renew_any: ANY student, whoever brought it (or nobody); else hers.
function serveOther(permissions: string[]) {
  const other = kid({ renew_due: true, mine: false });
  mockApi.onRead(async ({ path }) =>
    path === '/auth/me'
      ? { permissions }
      : path === FAMILY
        ? { students: [other] }
        : details({ mine: false }),
  );
}

test('not hers, with sales.renew_any: «تجديد» opens the subscribe screen for that child', async () => {
  serveOther(['self.sales', 'self.sales_money', 'sales.renew_any']);
  await open();
  await fireEvent.press(
    await screen.findByRole('button', { name: m.renewFor.replace('{name}', 'يوسف أحمد') }),
  );
  expect(router.push).toHaveBeenCalledWith({
    pathname: '/sales/inbox/sales-subscribe',
    params: { phone: PHONE, studentId: 'st1', renew: '1' },
  });
});

test('not hers, without sales.renew_any: no money action and the family is never read', async () => {
  serveOther(['self.sales', 'self.sales_money']);
  await open();
  expect(await screen.findByRole('header', { name: 'يوسف أحمد' })).toBeTruthy();
  await waitFor(() => expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/auth/me' }));
  expect(mockApi.reads()).not.toContainEqual({ method: 'GET', path: FAMILY });
  expect(screen.queryByText(m.renew)).toBeNull();
});

test('«تعديل عدد الحلقات المستخدمة» on the current package only with subscriptions.edit_terms', async () => {
  serve(kid({}), ['self.sales', 'subscriptions.edit_terms']);
  await open();
  expect(
    await screen.findByRole('button', { name: t.salesMoney.usedBeforeEdit.action }),
  ).toBeTruthy();
});

test('a normal assistant (subscriptions.set_start_date only): no «تعديل عدد الحلقات المستخدمة»', async () => {
  serve(kid({}), ['self.sales', 'subscriptions.set_start_date']);
  await open();
  expect(await screen.findByRole('header', { name: 'يوسف أحمد' })).toBeTruthy();
  await waitFor(() => expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/auth/me' }));
  expect(screen.queryByRole('button', { name: t.salesMoney.usedBeforeEdit.action })).toBeNull();
});

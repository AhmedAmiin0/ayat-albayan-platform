import { act, fireEvent, screen, waitFor } from '@testing-library/react-native';
import type { SalesFamilyView } from '@ab/shared';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { familyOf, kid, openSub, SUB } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  both,
  brotherKid,
  brotherOnly,
  enterAmount,
  noneOpen,
  openTransfer,
  pickChild,
  save,
  transfersOf,
} from '@/sales-subscribe/testing/transfer-screen';

// A package is cancelled on the screen its transfer is entered on. Only what was entered for that
// package goes with it, however late the answer comes.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({ supabase: {} }));
const mockOpened: { subscriptionId?: string } = {};
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223', ...mockOpened }),
}));

const m = t.salesMoney;
const sister = openSub({
  id: 'sub-3',
  student: { id: 'kid-3', code: 'AB-0203', name: 'هند' },
  due: 70,
});
const sisterKid = kid({ id: 'kid-3', name: 'هند', open: [sister] });
const three = familyOf(kid({ open: [openSub()] }), brotherKid, sisterKid);
const isCheck = (path: string) => path.startsWith('/sales/packages/');
const free = { subscriptionId: SUB, block: null, lessons: 0 };
const familyIs = (family: () => SalesFamilyView) =>
  mockApi.onRead(({ path }) => (isCheck(path) ? free : family()));

/** The package is cancelled and that is confirmed; the server answers when the test says so. */
async function cancelOnTheWay() {
  const wire = new Map<'answer', (value: unknown) => void>();
  mockApi.onWrite(() => new Promise((answer) => wire.set('answer', answer)));
  await fireEvent.press(screen.getByRole('button', { name: t.subscriptions.cancel.action }));
  const confirm = { name: t.subscriptions.cancel.confirm, disabled: false };
  await fireEvent.press(await screen.findByRole('button', confirm));
  await waitFor(() => expect(wire.has('answer')).toBe(true));
  return () =>
    act(async () => {
      wire.get('answer')?.({});
      await new Promise((drawn) => setTimeout(drawn, 0));
    });
}

beforeEach(() => {
  mockApi.reset();
  delete mockOpened.subscriptionId;
});

test('the package is cancelled here after an entry: its form goes with it', async () => {
  const family = await openTransfer(mockApi, familyOf(kid({ open: [openSub()] })));
  await enterAmount('100');
  familyIs(() => noneOpen);
  const answer = await cancelOnTheWay();
  await answer();
  await family.settled();
  expect(await screen.findByText(m.nothingDue)).toBeTruthy();
});

test('answered while another child’s transfer is entered: that entry stays and is what is sent', async () => {
  mockOpened.subscriptionId = 'sub-3';
  const family = await openTransfer(mockApi, three);
  familyIs(() => three);
  await pickChild('ريم');
  const answer = await cancelOnTheWay();
  await pickChild('سالم');
  await enterAmount('50');
  familyIs(() => familyOf(kid(), brotherKid, sisterKid));
  await answer();
  await family.settled();
  expect(screen.getByRole('radio', { name: /سالم/, checked: true })).toBeTruthy();
  expect(amountField()).toHaveProp('value', '50');
  mockApi.onWrite(() => new Promise(() => undefined));
  await save();
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(1));
  expect(transfersOf(mockApi)).toMatchObject([{ body: { subscriptionId: 'sub-2', amount: 50 } }]);
});

test('cancelled, but the family cannot be read again: the error page, never the cancelled package', async () => {
  mockOpened.subscriptionId = SUB;
  await openTransfer(mockApi, both);
  await enterAmount('100');
  familyIs(() => both);
  const answer = await cancelOnTheWay();
  mockApi.onRead(() => {
    throw new TypeError('Network request failed');
  });
  await answer();
  const again = await screen.findByRole('button', { name: t.mobile.retry });
  expect(screen.queryByLabelText(t.payments.amount)).toBeNull();
  familyIs(() => brotherOnly);
  await fireEvent.press(again);
  await waitFor(() => expect(amountField()).toHaveProp('value', '90'));
});

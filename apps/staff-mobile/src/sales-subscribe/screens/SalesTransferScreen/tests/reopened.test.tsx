import { screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { onTheWay } from '@/payments/testing/on-the-way';
import { bookedText } from '@/sales-subscribe/lib/package-text';
import { SUB } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  both,
  drawn,
  enterAmount,
  hundred,
  openTransfer,
  partPaid,
  pickChild,
  requestIdsOf,
  save,
  transfersOf,
} from '@/sales-subscribe/testing/transfer-screen';

// The family's list shows the old rest until it is read again after the booking. A screen that is
// closed and opened again in that time must know what the closed one has sent.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

const m = t.salesMoney;
const saveButton = () => screen.queryByRole('button', { name: m.saveTransfer });
const lost = new TypeError('Network request failed');

/** The first child's 100 is on its way; the screen is closed and opened again. */
async function savedThenReopened() {
  const family = await openTransfer(mockApi, both);
  await pickChild('ريم');
  await enterAmount('100');
  const wire = onTheWay(mockApi);
  await save();
  await family.reopen();
  return { family, wire };
}

/** The first child's 100 is booked and confirmed, and the family is not read again yet. */
async function bookedButNotRead() {
  const family = await openTransfer(mockApi, both);
  await pickChild('ريم');
  await enterAmount('100');
  mockApi.onWrite(() => hundred);
  const held = new Map<'read', () => void>();
  mockApi.onRead(() => new Promise((read) => held.set('read', () => read(partPaid))));
  await save();
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
  const read = async () => {
    held.get('read')?.();
    await family.settled();
    await drawn();
  };
  return { family, read };
}

beforeEach(() => mockApi.reset());

test('closed while the save is on its way: the button waits, then the booking is told', async () => {
  const { family, wire } = await savedThenReopened();
  await pickChild('ريم');
  expect(await screen.findByRole('button', { name: m.saving })).toBeDisabled();
  expect(amountField()).toHaveProp('value', '100');
  family.now(partPaid);
  await wire.answer(hundred);
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
  await family.settled();
  await drawn();
  expect(screen.getByText(m.becameSubscribed)).toBeTruthy();
  expect(transfersOf(mockApi)).toHaveLength(1);
});

test('booked while another package is on the screen opened again: told there in one line', async () => {
  const { family, wire } = await savedThenReopened();
  await pickChild('سالم');
  family.now(partPaid);
  await wire.answer(hundred);
  expect(await screen.findByText(bookedText(hundred))).toBeTruthy();
});

test('changed after it was opened again: the answer still ends that transfer', async () => {
  const { wire } = await savedThenReopened();
  await pickChild('ريم');
  await enterAmount('150');
  await wire.answer(hundred);
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
  expect(saveButton()).toBeNull();
});

test('the answer is lost: the entry is there again, and the next press sends the same id', async () => {
  const { family, wire } = await savedThenReopened();
  await wire.refuse(lost);
  await family.reopen();
  await pickChild('ريم');
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  expect(amountField()).toHaveProp('value', '100');
  await save();
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(2));
  const [first, second] = requestIdsOf(mockApi);
  expect(second).toBe(first);
});

test('confirmed, closed and opened again before the family is read: never the old rest', async () => {
  const { family, read } = await bookedButNotRead();
  await family.reopen();
  await pickChild('ريم');
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
  expect(saveButton()).toBeNull();
  await read();
  expect(screen.getByText(m.becameSubscribed)).toBeTruthy();
});

test('opened again once the family is read: an ordinary package with what is still due', async () => {
  const { family, read } = await bookedButNotRead();
  await read();
  family.now(partPaid);
  await family.reopen();
  expect(screen.queryByText(bookedText(hundred))).toBeNull();
  await pickChild('ريم');
  expect(amountField()).toHaveProp('value', '80');
  await save();
  await waitFor(() => expect(transfersOf(mockApi)).toHaveLength(2));
  expect(transfersOf(mockApi)[1]).toMatchObject({ body: { subscriptionId: SUB, amount: 80 } });
  const [first, second] = requestIdsOf(mockApi);
  expect(second).not.toBe(first);
});

test('the family stays unreadable: the booking is still told, and nothing can be saved', async () => {
  const { family, wire } = await savedThenReopened();
  mockApi.onRead(() => {
    throw lost;
  });
  await wire.answer(hundred);
  await family.settled();
  await family.reopen();
  expect(await screen.findByText(bookedText(hundred))).toBeTruthy();
  expect(saveButton()).toBeNull();
});

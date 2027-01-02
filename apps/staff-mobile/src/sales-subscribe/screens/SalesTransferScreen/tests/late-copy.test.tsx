import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { familyOf, kid, openSub } from '@/sales-subscribe/testing/fixtures';
import {
  amountField,
  both,
  brotherKid,
  brotherOnly,
  copyOnTheWay,
  drawn,
  enterAmount,
  hundred,
  openTransfer,
  partPaid,
  pickChild,
  save,
} from '@/sales-subscribe/testing/transfer-screen';

// A chat file is copied on the server, and its answer may find another package on the screen, a
// newer list, or its transfer booked already.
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
const slipName = m.attachmentN.replace('{n}', '1');
const sister = openSub({
  id: 'sub-3',
  student: { id: 'kid-3', code: 'AB-0203', name: 'هند' },
  due: 70,
});
const withSister = familyOf(
  kid({ open: [openSub()] }),
  brotherKid,
  kid({ id: 'kid-3', name: 'هند', open: [sister] }),
);
const shown = (name: string) =>
  screen.getByRole('radio', { name: new RegExp(name), checked: true });

beforeEach(() => mockApi.reset());

test('its transfer is booked and told by then: the slip does not go to the next one', async () => {
  const family = await openTransfer(mockApi, both);
  await pickChild('سالم');
  await enterAmount('50');
  await pickChild('ريم');
  const copied = await copyOnTheWay(mockApi, () => partPaid);
  mockApi.onWrite(() => hundred);
  await enterAmount('100');
  await save();
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
  await family.settled();
  await drawn();
  await pickChild('سالم');
  await pickChild('ريم');
  await waitFor(() => expect(amountField()).toHaveProp('value', '80'));
  await copied();
  expect(amountField()).toHaveProp('value', '80');
  expect(screen.queryByText(slipName)).toBeNull();
});

test('someone else has paid a part by then: the amount offered is what is still due', async () => {
  const family = await openTransfer(mockApi, both);
  await pickChild('ريم');
  const copied = await copyOnTheWay(mockApi, () => partPaid);
  await pickChild('سالم');
  await family.again();
  await copied();
  await pickChild('ريم');
  expect(await screen.findByText(slipName)).toBeTruthy();
  expect(amountField()).toHaveProp('value', '80');
});

test('a package that is new in the list is on the screen: it stays there with its entry', async () => {
  const family = await openTransfer(mockApi, both);
  await pickChild('ريم');
  const copied = await copyOnTheWay(mockApi, () => withSister);
  await pickChild('سالم');
  await family.again();
  await pickChild('هند');
  await enterAmount('20');
  await copied();
  expect(shown('هند')).toBeTruthy();
  expect(amountField()).toHaveProp('value', '20');
  await pickChild('ريم');
  expect(await screen.findByText(slipName)).toBeTruthy();
});

test('its package is cancelled here by then: it does not come back', async () => {
  await openTransfer(mockApi, both);
  await pickChild('ريم');
  const copied = await copyOnTheWay(mockApi, () => brotherOnly);
  mockApi.onWrite(() => ({}));
  await fireEvent.press(screen.getByRole('button', { name: t.subscriptions.cancel.action }));
  const confirm = { name: t.subscriptions.cancel.confirm, disabled: false };
  await fireEvent.press(await screen.findByRole('button', confirm));
  await waitFor(() => expect(amountField()).toHaveProp('value', '90'));
  await copied();
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
  expect(amountField()).toHaveProp('value', '90');
});

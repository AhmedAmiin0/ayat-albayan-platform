import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { createContext, use } from 'react';
import { View } from 'react-native';
import { z } from 'zod';
import { money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { bookedText } from '@/sales-subscribe/lib/package-text';
import { SalesTransferScreen } from '@/sales-subscribe/screens/SalesTransferScreen/SalesTransferScreen';
import { familyOf, kid, openSub, salesPayment } from '@/sales-subscribe/testing/fixtures';
import { drawn } from '@/sales-subscribe/testing/transfer-screen';
import { bookingServer } from '@/test/one-booking';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { earlierLine } from '@/test/money/earlier-line';

// One transfer screen is opened over another that stays below it, both for the same package.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({ supabase: {} }));
const MockChat = createContext('');
const mockRoute = {
  useParams: () => ({ phone: use(MockChat) }),
};
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => mockRoute.useParams(),
}));

const m = t.salesMoney;
const FATHER = '+966501112223';
const MOTHER = '+966501112224';
const sentAmount = z.object({ amount: z.number() });

/** 180 is owed; the screen of the father's chat is above the one of `below`. */
async function twoScreens(below: string) {
  mockApi.reset();
  const server = bookingServer(mockApi, {
    path: '/sales/payments',
    book: ({ body }) => ({ ...salesPayment(), amount: sentAmount.parse(body).amount }),
    read: (_request, booked) => {
      const paid = booked.reduce((sum, { amount }) => sum + amount, 0);
      return familyOf(kid({ open: paid < 180 ? [openSub({ paid, due: 180 - paid })] : [] }));
    },
  });
  const client = createTestQueryClient();
  const screens = [
    ['below', below],
    ['above', FATHER],
  ] as const;
  await renderWithQuery(
    <>
      {screens.map(([at, phone]) => (
        <MockChat key={at} value={phone}>
          <View testID={at}>
            <SalesTransferScreen />
          </View>
        </MockChat>
      ))}
    </>,
    client,
  );
  const on = (at: 'below' | 'above') => within(screen.getByTestId(at));
  const button = (at: 'below' | 'above') =>
    on(at).queryByRole('button', { name: m.saveTransfer, disabled: false });
  const settled = async () => {
    await drawn();
    await waitFor(() => expect(client.isFetching() + client.isMutating()).toBe(0));
    await drawn();
  };
  await waitFor(() => expect(button('below') && button('above')).toBeTruthy());
  const enter = (at: 'below' | 'above', amount: string) =>
    fireEvent.changeText(on(at).getByLabelText(t.payments.amount), amount);
  const press = async (at: 'below' | 'above') => {
    await fireEvent.press(on(at).getByRole('button', { name: m.saveTransfer }));
    await settled();
  };
  return { server, on, button, enter, press };
}

test.each([
  ['the same chat', FATHER],
  ['the chat of the other parent', MOTHER],
])('booked above: the screen below, of %s, is told it too', async (_chat, below) => {
  const { server, on, button, press } = await twoScreens(below);
  await press('above');
  expect(server.bookings()).toBe(1);
  expect(button('below')).toBeNull();
  expect(on('below').getByText(bookedText(salesPayment()))).toBeTruthy();
});

test('entered on both, lost above, pressed below: that press repeats the id', async () => {
  const { server, enter, press } = await twoScreens(FATHER);
  await enter('below', '100');
  await enter('above', '100');
  server.next('lost');
  await press('above');
  await press('below');
  expect(server.bookings()).toBe(1);
  expect(new Set(server.ids()).size).toBe(1);
  expect(server.ids()).toHaveLength(2);
});

const named = (text: string, amount: number) => text.replace('{amount}', money(amount, 'SAR'));

test('entered on both, lost above and counted: pressed below, that is an earlier try', async () => {
  const { server, on, enter, press } = await twoScreens(MOTHER);
  await enter('below', '90');
  await enter('above', '90');
  server.next('lost');
  await press('above');
  await press('below');
  expect(server.bookings()).toBe(1);
  expect(on('below').getByText(earlierLine(money(90, 'SAR')))).toBeTruthy();
});

test.each([
  ['the same chat', FATHER],
  ['the chat of the other parent', MOTHER],
])(
  'entered on both and booked above: the one below, of %s, says so, and stays',
  async (_, chat) => {
    const { on, button, enter, press } = await twoScreens(chat);
    await enter('below', '60');
    await enter('above', '90');
    await press('above');
    expect(on('below').getByText(named(t.payments.bookedBefore, 90))).toBeTruthy();
    expect(on('below').getByLabelText(t.payments.amount)).toHaveProp('value', '60');
    expect(button('below')).toBeTruthy();
    await press('below');
    expect(on('below').queryByText(named(t.payments.bookedBefore, 90))).toBeNull();
  },
);

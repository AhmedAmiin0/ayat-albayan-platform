import { screen, fireEvent } from '@testing-library/react-native';
import { money, t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { z } from 'zod';
import { SalesTransferScreen } from '@/sales-subscribe/screens/SalesTransferScreen/SalesTransferScreen';
import { familyOf, kid, openSub, salesPayment } from '@/sales-subscribe/testing/fixtures';
import { amountField, enterAmount } from '@/sales-subscribe/testing/transfer-screen';
import { earlierLine } from '@/test/money/earlier-line';
import { bookingServer, ONE_BOOKING, type MoneyForm } from '@/test/one-booking';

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
const sentAmount = z.object({ amount: z.number() });
const noteField = () => screen.getByLabelText(m.note);

/** 100 of the 180 owed, with a note. */
const transfer = (): MoneyForm => ({
  server: bookingServer(mockApi, {
    path: '/sales/payments',
    book: ({ body }) => ({ ...salesPayment(), amount: sentAmount.parse(body).amount }),
    read: (_request, booked) => {
      const paid = booked.reduce((sum, { amount }) => sum + amount, 0);
      return familyOf(kid({ open: [openSub({ paid, due: 180 - paid })] }));
    },
  }),
  ui: () => <SalesTransferScreen />,
  words: { save: m.saveTransfer, saving: m.saving },
  fill: async () => {
    await enterAmount('100');
    await fireEvent.changeText(noteField(), 'من الأب');
  },
  filled: () => {
    expect(amountField()).toHaveProp('value', '100');
    expect(noteField()).toHaveProp('value', 'من الأب');
  },
  told: () => expect(screen.getByText(m.becameSubscribed)).toBeTruthy(),
  found: () => expect(screen.getByText(earlierLine(money(100, 'SAR')))).toBeTruthy(),
});

beforeEach(() => mockApi.reset());

test.each(Object.entries(ONE_BOOKING))('%s', (_case, run) => run(transfer()));

import { type FormLine, holdsInEveryRun, type Told } from '@ab/testing/money-runs';
import { act, cleanup, fireEvent, screen } from '@testing-library/react-native';
import { z } from 'zod';
import { REMEMBERED_MS } from '@ab/client-core/money-save';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { balanceOf, payment, subscription } from '@/payments/fixtures';
import { PaymentScreen } from '@/payments/screens/PaymentScreen/PaymentScreen';
import { createTestQueryClient, renderWithQuery } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockBack = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: () => mockBack(), canDismiss: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 's1' }),
}));

beforeEach(() => void jest.useFakeTimers());
afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
});

const sent = z.looseObject({ clientRequestId: z.string(), amount: z.number() });
const [earlierStart = ''] = t.payments.bookedEarlier.split('{amount}');
const pass = async (ms: number) => {
  await act(async () => jest.advanceTimersByTimeAsync(ms));
};

/** The payment screen of a student; its button waits for a balance of now. */
function paymentScreen(line: FormLine) {
  mockApi.reset();
  const client = createTestQueryClient();
  const told: Told[] = [];
  const shown = { open: false, earlier: false };
  mockBack.mockImplementation(() => told.push({ said: 'recorded' }));
  mockApi.onWrite(async ({ body }) => {
    const { clientRequestId, amount } = sent.parse(body);
    const answer = await line.send(clientRequestId, amount);
    return { ...payment(), ...answer };
  });
  mockApi.onRead(async () => balanceOf(subscription({ price: 10_000, paid: await line.read() })));
  const button = (name: string) => screen.queryByRole('button', { name, disabled: false });
  const field = () => screen.queryByLabelText(t.payments.amount);
  const close = async () => {
    shown.open = false;
    await cleanup();
  };
  return {
    open: async () => {
      await renderWithQuery(<PaymentScreen />, client);
      Object.assign(shown, { open: true, earlier: false });
      await pass(10);
      const wallet = screen.queryByRole('radio', { name: t.enums.paymentMethod.wallet });
      if (wallet) await fireEvent.press(wallet);
      else await close();
      return wallet !== null;
    },
    close,
    enter: async (amount: number) => {
      const again = button(t.mobile.retry);
      if (again) await fireEvent.press(again);
      await pass(10);
      const input = field();
      if (input && input.props.value !== String(amount))
        await fireEvent.changeText(input, String(amount));
    },
    press: () => {
      const { onClick, onPress = onClick } = button(t.payments.mobile.record)?.props ?? {};
      onPress?.({});
    },
    settle: async () => {
      await pass(10);
      const line = shown.open && screen.queryByText(new RegExp(earlierStart));
      const earlier = Boolean(line);
      if (earlier && !shown.earlier) told.push({ said: 'earlier' });
      shown.earlier = earlier;
    },
    anHour: () => pass(REMEMBERED_MS + 1),
    told: () => told.splice(0),
  };
}

test('one wish is booked once, and the screen says only what the server holds', async () => {
  await holdsInEveryRun(paymentScreen, { runs: 30 });
}, 120_000);

import { type FormLine, holdsInEveryRun, type Told } from '@ab/testing/money-runs';
import { act, cleanup, fireEvent, screen } from '@testing-library/react-native';
import { z } from 'zod';
import { REMEMBERED_MS } from '@ab/client-core/money-save';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { SalesTransferScreen } from '@/sales-subscribe/screens/SalesTransferScreen/SalesTransferScreen';
import { familyOf, kid, openSub, salesPayment } from '@/sales-subscribe/testing/fixtures';
import { createTestQueryClient, renderWithQuery } from '@/test/query';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({ supabase: {} }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canDismiss: () => true, canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

beforeEach(() => void jest.useFakeTimers());
afterEach(async () => {
  await cleanup();
  jest.useRealTimers();
});

const PRICE = 10_000;
const sent = z.looseObject({ clientRequestId: z.string(), amount: z.number() });
const [earlierStart = ''] = t.payments.bookedEarlier.split('{amount}');
const pass = async (ms: number) => {
  await act(async () => jest.advanceTimersByTimeAsync(ms));
};
const button = (name: string) => screen.queryByRole('button', { name, disabled: false });
const pressed = async (name: string) => {
  const found = button(name);
  if (found) await fireEvent.press(found);
  await pass(10);
};
const field = () => screen.queryByLabelText(t.payments.amount);

/** The transfer screen of a chat with one package; its own confirmation tells what was booked. */
function transferScreen(line: FormLine) {
  mockApi.reset();
  const client = createTestQueryClient();
  client.setDefaultOptions({ ...client.getDefaultOptions(), mutations: {} });
  const told: Told[] = [];
  const shown = { open: false, done: false };
  mockApi.onWrite(async ({ body }) => {
    const { clientRequestId, amount } = sent.parse(body);
    return { ...salesPayment(), ...(await line.send(clientRequestId, amount)) };
  });
  mockApi.onRead(async () => {
    const paid = await line.read();
    return familyOf(kid({ open: [openSub({ price: PRICE, paid, due: PRICE - paid })] }));
  });
  const close = async () => {
    shown.open = false;
    await cleanup();
  };
  return {
    open: async () => {
      await renderWithQuery(<SalesTransferScreen />, client);
      Object.assign(shown, { open: true, done: false });
      await pass(10);
      await pressed(t.salesMoney.done);
      if (field() === null) await close();
      return shown.open;
    },
    close,
    enter: async (amount: number) => {
      await pressed(t.salesMoney.done);
      await pressed(t.mobile.retry);
      const input = field();
      if (input && input.props.value !== String(amount))
        await fireEvent.changeText(input, String(amount));
    },
    press: () => {
      const { onClick, onPress = onClick } = button(t.salesMoney.saveTransfer)?.props ?? {};
      onPress?.({});
    },
    settle: async () => {
      await pass(10);
      if (!shown.open) return;
      const done = button(t.salesMoney.done) !== null;
      const earlier = screen.queryByText(new RegExp(earlierStart)) !== null;
      if (done && !shown.done) told.push({ said: earlier ? 'earlier' : 'recorded' });
      shown.done = done;
    },
    anHour: () => pass(REMEMBERED_MS + 1),
    told: () => told.splice(0),
  };
}

test('one wish is booked once, and the screen says only what the server holds', async () => {
  await holdsInEveryRun(transferScreen, { runs: 30 });
}, 120_000);

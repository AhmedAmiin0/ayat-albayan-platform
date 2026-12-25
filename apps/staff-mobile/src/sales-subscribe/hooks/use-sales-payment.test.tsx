import { act, renderHook } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { onTheWay } from '@/payments/testing/on-the-way';
import { draftFor } from '@/sales-subscribe/lib/transfer-form';
import { openSub, PHONE } from '@/sales-subscribe/testing/fixtures';
import { drawn } from '@/sales-subscribe/testing/transfer-screen';
import { createTestQueryClient, queryWrapper } from '@/test/query';
import { useSalesPayment } from './use-sales-payment';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({ supabase: {} }));

const sub = openSub();
const HERE = '10000000-0000-4000-8000-000000000001';
const THERE = '10000000-0000-4000-8000-000000000002';
const sentAs = (clientRequestId: string) => {
  const sent = {
    subscriptionId: sub.id,
    amount: 100,
    currency: 'SAR',
    note: null,
    attachments: [],
  };
  const entry = { sub, draft: draftFor(sub), clientRequestId };
  return { ...sent, paidAt: '2026-10-12T09:00:00.000Z', entry };
};

/** Two open screens of one chat: the package is only looked at `here`, and paid for `there`. */
async function twoScreens() {
  const wire = onTheWay(mockApi);
  const wrapper = queryWrapper(createTestQueryClient());
  const screenWith = (clientRequestId: string) =>
    renderHook(
      (id: string) =>
        useSalesPayment({ sub, phone: PHONE, bind: {}, clientRequestId: id, onBooked: jest.fn() }),
      { initialProps: clientRequestId, wrapper },
    );
  const here = await screenWith(HERE);
  const there = await screenWith(THERE);
  await act(async () => there.result.current.send(sentAs(THERE)));
  await drawn();
  return { here, wire };
}

beforeEach(() => mockApi.reset());

test('paid for on another open screen: this one waits, and its press sends nothing', async () => {
  const { here } = await twoScreens();
  expect(here.result.current).toMatchObject({ saving: true, error: null });
  await act(async () => here.result.current.send(sentAs(HERE)));
  expect(mockApi.writes()).toHaveLength(1);
});

test('the entry takes over that screen’s id: why its save failed stands here too, at once', async () => {
  const { here, wire } = await twoScreens();
  await here.rerender(THERE);
  expect(here.result.current).toMatchObject({ saving: true, error: null });
  const lost = new TypeError('Network request failed');
  await wire.refuse(lost);
  await drawn();
  expect(here.result.current).toMatchObject({ saving: false, error: lost });
  await here.rerender(HERE);
  expect(here.result.current.error).toBeNull();
  await here.rerender(THERE);
  expect(here.result.current.error).toBe(lost);
});

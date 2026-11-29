import { renderApp, resetApp } from '@/test/app-router'; // first: its jest.mock calls must precede the app
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { GUARDIAN_PHONE, inboxBackend } from '@/inbox/shared/flow-backend';
import { familyOf, kid, openSub, SUB } from './testing/fixtures';

const m = t.salesMoney;
const duplicate = new ApiError(409, {
  code: 'duplicate_open_package',
  message: 'duplicate_open_package',
  id: SUB,
});

beforeEach(resetApp);

function backendWithOpenPackage() {
  const { backend } = inboxBackend();
  backend
    .on('GET /auth/me', () => ({
      role: 'admin',
      permissions: ['inbox.read', 'self.sales', 'self.sales_money'],
    }))
    .on('GET /sales/money/family', () => familyOf(kid({ open: [openSub()] })))
    .on(
      'POST /sales/subscriptions/quote',
      () => jest.requireActual('./testing/fixtures').salesQuote,
    )
    .on('GET /sales/booking/course', () =>
      jest.requireActual('@/sales-course/testing/fixtures').courseView(),
    )
    .on('GET /sales/booking/teachers', () => [])
    .on('GET /sales/money/chat-receipts', () => [])
    .on('POST /sales/subscriptions', () => openSub())
    .failOnce('POST /sales/subscriptions', duplicate)
    .failOnce('POST /sales/subscriptions', duplicate);
  return backend;
}

test('the same package saved again: «already open», one key for both taps, «open» goes to its transfer', async () => {
  const backend = backendWithOpenPackage();
  const app = await renderApp({
    url: `/inbox/sales-subscribe?phone=${encodeURIComponent(GUARDIAN_PHONE)}`,
    backend,
  });
  const save = async () =>
    fireEvent.press(
      await screen.findByRole('button', { name: m.saveSubscription, disabled: false }),
    );
  await save();
  expect(await screen.findByText(t.openPackage.duplicate)).toBeTruthy();
  await save();
  await waitFor(() => expect(backend.sent('POST /sales/subscriptions')).toHaveLength(2));
  const [first, again] = backend
    .sent('POST /sales/subscriptions')
    .map((c) => c.body as { clientRequestId: string });
  expect(again?.clientRequestId).toBe(first?.clientRequestId);
  await fireEvent.press(await screen.findByRole('button', { name: t.openPackage.open }));
  await waitFor(() => expect(app.pathname()).toBe('/inbox/sales-transfer'));
});

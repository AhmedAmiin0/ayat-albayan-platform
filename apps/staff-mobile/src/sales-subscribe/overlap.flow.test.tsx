import { counted } from '@ab/core';
import { renderApp, resetApp } from '@/test/app-router'; // first: its jest.mock calls must precede the app
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { addCalendarDays, RIYADH_TZ } from '@ab/time';
import { dayLabel } from '@/calendar';
import { localDate } from '@/today';
import { currentServerNow } from '@ab/client-core';
import { GUARDIAN_PHONE, inboxBackend } from '@/inbox/shared/flow-backend';
import { familyOf, kid, openSub, SUB } from './testing/fixtures';

const m = t.salesMoney;
const TODAY = localDate(currentServerNow(), RIYADH_TZ);
const FROM = addCalendarDays(TODAY, 1);
const o = t.openPackage;
const overlap = (extra: Record<string, unknown>) =>
  new ApiError(400, { code: 'renewal_overlaps_current', from: FROM, ...extra });
const duplicate = new ApiError(409, { code: 'duplicate_open_package', id: SUB });
const CANCEL = 'POST /sales/subscriptions/:id/cancel';

beforeEach(resetApp);

function backendFailing(error: ApiError) {
  const { backend } = inboxBackend();
  backend
    .on('GET /auth/me', () => ({
      role: 'admin',
      permissions: ['inbox.read', 'self.sales', 'self.sales_money', 'subscriptions.set_start_date'],
    }))
    .on('GET /sales/money/family', () => familyOf(kid({ open: [openSub()] })))
    .on('POST /sales/subscriptions/quote', () => jest.requireActual('./testing/fixtures').salesQuote)
    .on('GET /sales/booking/course', () => jest.requireActual('@/sales-course/testing/fixtures').courseView())
    .on('GET /sales/booking/teachers', () => [])
    .on('GET /sales/money/chat-receipts', () => [])
    .on('GET /sales/packages/:id/cancel', () => ({ subscriptionId: SUB, block: null, lessons: 8 }))
    .on(CANCEL, () => ({ ...openSub({ status: 'cancelled' }), cancelledLessons: 8 }))
    .on('POST /sales/subscriptions', () => openSub())
    .failOnce('POST /sales/subscriptions', error);
  return backend;
}

const open = async (error: ApiError) => {
  const backend = backendFailing(error);
  await renderApp({
    url: `/inbox/sales-subscribe?phone=${encodeURIComponent(GUARDIAN_PHONE)}`,
    backend,
  });
  const save = async () =>
    fireEvent.press(await screen.findByRole('button', { name: m.saveSubscription, disabled: false }));
  await save();
  return { backend, save };
};

test('an unpaid package in the way: its words, «start from» fills the day, no auto-send', async () => {
  const { backend, save } = await open(
    overlap({ id: SUB, status: 'unpaid', until: TODAY }),
  );
  const words = o.overlapUnpaid
    .replace('{until}', dayLabel(TODAY))
    .replace('{from}', dayLabel(FROM));
  expect(await screen.findByText(words)).toBeTruthy();
  await fireEvent.press(
    screen.getByRole('button', { name: o.startFrom.replace('{from}', dayLabel(FROM)) }),
  );
  expect(backend.sent('POST /sales/subscriptions')).toHaveLength(1);
  await save();
  await waitFor(() => expect(backend.sent('POST /sales/subscriptions')).toHaveLength(2));
  expect(backend.sent('POST /sales/subscriptions')[1]?.body).toMatchObject({ startsOn: FROM });
});

test('«cancel the unpaid package»: the count, the cancel of that id, the error is cleared', async () => {
  const { backend } = await open(overlap({ id: SUB, status: 'unpaid', until: TODAY }));
  await fireEvent.press(await screen.findByRole('button', { name: o.cancelUnpaid }));
  expect(await screen.findByText(counted(t.subscriptions.cancel.lessons, 8))).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.subscriptions.cancel.confirm }));
  await waitFor(() => expect(screen.queryByText(t.subscriptions.cancel.body)).toBeNull());
  expect(backend.sent(CANCEL)).toHaveLength(1);
  await waitFor(() => expect(screen.queryByRole('button', { name: o.cancelUnpaid })).toBeNull());
});

test('a running package: «until» and «from» words, no cancel', async () => {
  await open(overlap({ id: SUB, status: 'active', until: TODAY }));
  const words = o.overlap
    .replace('{until}', dayLabel(TODAY))
    .replace('{from}', dayLabel(FROM));
  expect(await screen.findByText(words)).toBeTruthy();
  expect(screen.queryByRole('button', { name: o.cancelUnpaid })).toBeNull();
});

test('a duplicate: «open» and «cancel the unpaid package» side by side', async () => {
  await open(duplicate);
  expect(await screen.findByRole('button', { name: o.open })).toBeTruthy();
  expect(screen.getByRole('button', { name: o.cancelUnpaid })).toBeTruthy();
});

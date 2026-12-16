import { priceList, PRICE_TABLE_V1 } from '@ab/money';
import { pricingRoutes } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { threadKey } from '@/inbox/thread/hooks/thread-cache';
import { bulkSa } from '@/finance/pricing/fixtures';
import { renderWithQuery } from '@/test/query';
import { QuoteSheet } from '@/inbox/composer/quote/QuoteSheet/QuoteSheet';
const mockCall = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (mockRequest: unknown) => mockCall(mockRequest),
}));

const PHONE = '+966501234567';
const LIST = {
  ...priceList({ table: PRICE_TABLE_V1, country: 'SA', students: 1, discount: 0 }),
  fx: null,
};
const PDF = { path: 'out/u/r/price-list.pdf', url: 'https://files.test/p', filename: 'x.pdf' };
const p = t.inbox.quote.pdf;
const button = (name: string) => screen.getByRole('button', { name });
const off = (name: string) => button(name).props.accessibilityState?.disabled;
const openUrl = jest.spyOn(Linking, 'openURL');

interface Sent {
  route?: { method: string; path: string };
  method?: string;
  path?: string;
  body: { clientRequestId: string };
}
const isRead = (r: Sent) => (r.route?.method ?? r.method ?? 'GET') === 'GET';
const read = (r: Sent) =>
  (r.route?.path ?? r.path ?? '').startsWith('/pricing/list') ? LIST : bulkSa;
const write = (r: Sent) => (r.route === pricingRoutes.listPdf ? PDF : { id: 'm1' });
const answer = async (r: Sent) => (isRead(r) ? read(r) : write(r));
const calls = () => mockCall.mock.calls.map(([r]) => r as Sent).filter((r) => !isRead(r));

beforeEach(() => {
  mockCall.mockReset().mockImplementation(answer);
  openUrl.mockReset().mockResolvedValue(true);
});

/** The open chat behind the sheet, whose next read has not answered. */
function SlowChat() {
  useQuery({ queryKey: threadKey(PHONE), queryFn: () => Promise.withResolvers<never>().promise });
  return null;
}

async function allPrices(open = true) {
  const onClose = jest.fn();
  await renderWithQuery(
    <>
      <SlowChat />
      <QuoteSheet phone={PHONE} open={open} onClose={onClose} />
    </>,
  );
  await screen.findByTestId('quote-preview');
  await fireEvent.press(screen.getByRole('radio', { name: t.inbox.quote.mode.all }));
  return onClose;
}

test('the PDF action shows only in the all-prices mode', async () => {
  await renderWithQuery(<QuoteSheet phone={PHONE} open onClose={jest.fn()} />);
  await screen.findByTestId('quote-preview');
  expect(screen.queryByRole('button', { name: p.create })).toBeNull();
  await fireEvent.press(screen.getByRole('radio', { name: t.inbox.quote.mode.all }));
  expect(button(p.create)).toBeTruthy();
});

test('creates the PDF for the chosen list, opens it, then sends it into the chat', async () => {
  const onClose = await allPrices();
  await fireEvent.press(button(p.create));
  await screen.findByRole('button', { name: p.open });
  const [made] = calls();
  expect(made).toMatchObject({
    route: pricingRoutes.listPdf,
    body: { country: 'SA', discount: 0 },
  });
  await fireEvent.press(button(p.open));
  expect(openUrl).toHaveBeenCalledWith(PDF.url);
  await fireEvent.press(button(p.send));
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(calls()[1]).toEqual({
    method: 'POST',
    path: `/threads/${encodeURIComponent(PHONE)}/file`,
    body: { clientRequestId: made?.body.clientRequestId, path: PDF.path, filename: PDF.filename },
  });
});

test('a new choice drops the prepared PDF: it is made again for the new prices', async () => {
  await allPrices();
  await fireEvent.press(button(p.create));
  await screen.findByRole('button', { name: p.open });
  await fireEvent.press(screen.getByRole('radio', { name: t.pricing.discounts['10'] }));
  expect(screen.queryByRole('button', { name: p.open })).toBeNull();
  expect(button(p.create)).toBeTruthy();
});

test('outside the 24 h window the PDF opens but cannot be sent', async () => {
  await allPrices(false);
  await fireEvent.press(button(p.create));
  await screen.findByRole('button', { name: p.open });
  expect(off(p.send)).toBe(true);
});

test('a failed PDF says so and sends nothing', async () => {
  const failed = new Error('render failed');
  mockCall.mockImplementation(async (r: Sent) =>
    r.route === pricingRoutes.listPdf ? Promise.reject(failed) : answer(r),
  );
  await allPrices();
  await fireEvent.press(button(p.create));
  expect(await screen.findByText(p.failed)).toBeTruthy();
  expect(screen.queryByRole('button', { name: p.send })).toBeNull();
});

test('the sheet closes once the API queued the PDF, without waiting for the chat to read again', async () => {
  const onClose = await allPrices();
  await fireEvent.press(button(p.create));
  await screen.findByRole('button', { name: p.open });
  await fireEvent.press(button(p.send));
  await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  expect(screen.queryByText(p.sending)).toBeNull();
});

test('the sheet stays open while the PDF is sent, so a refusal shows', async () => {
  const sending = Promise.withResolvers<never>();
  mockCall.mockImplementation(async (r: Sent) =>
    r.path?.endsWith('/file') ? sending.promise : answer(r),
  );
  const onClose = await allPrices();
  await fireEvent.press(button(p.create));
  await screen.findByRole('button', { name: p.open });
  await fireEvent.press(button(p.send));
  await screen.findByText(p.sending);
  await fireEvent.press(button(t.inbox.quote.close));
  expect(onClose).not.toHaveBeenCalled();
  sending.reject(new ApiError(400, { code: 'file_path' }));
  expect(await screen.findByText(t.inbox.error.file_path)).toBeTruthy();
});

import { fireEvent, screen } from '@testing-library/react-native';
import { cachedList, huda } from '@/inbox/shared/fixtures';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { BookTrialScreen } from './BookTrialScreen';
import { booked, SUN_17 } from '@/booking/testing/fixtures';
import { uploadInvoice } from '@/booking/invoice/invoice-upload';
import { fakeBookingApi, LEADS_KEY, walkPackageToInvoice } from '@/booking/testing/test-utils';
import { fakeNow } from '@/test/fake-now';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/core/lib/receipts/receipt', () => ({ pickReceipt: jest.fn() }));
jest.mock('@/booking/invoice/invoice-upload', () => ({ uploadInvoice: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({
    leadId: 'a1',
    phone: '+966552147730',
    name: 'هدى سالم',
    mode: 'subscribe',
  }),
}));

const MEDIA = '/threads/%2B966552147730/media';
const MESSAGE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

// The picked lessons (from Sunday 4 Oct 2026) lie ahead: «now» is Friday 2 Oct.
beforeEach(() => {
  fakeNow(new Date('2026-10-02T06:00:00Z'));
  jest.clearAllMocks();
  mockApi.clear();
  const api = fakeBookingApi();
  mockApi.onRead(({ path }) =>
    path === MEDIA
      ? Promise.resolve([
          {
            message_id: MESSAGE,
            created_at: '2026-10-02T10:00:00.000Z',
            mime: 'application/pdf',
            caption: 'تحويل بنكي',
            expired: false,
          },
        ])
      : api.fetch(path),
  );
});
afterEach(() => jest.useRealTimers());

test('the invoice saved from the guardian’s chat books by message id: nothing is uploaded from the phone', async () => {
  const client = createTestClientWithLead();
  await renderWithQuery(<BookTrialScreen />, client);
  await walkPackageToInvoice();
  await press(t.booking.invoice.fromChat);
  await fireEvent.press(await screen.findByText('تحويل بنكي'));
  expect(await screen.findByText(t.booking.mobile.pdfFile)).toBeTruthy(); // the picked PDF's tile
  await press(t.booking.next);
  expect(screen.getByText(t.booking.invoice.fromChat)).toBeTruthy(); // the review row

  mockApi.onWrite(() => booked(SUN_17));
  await press(t.booking.submit);
  await screen.findByText(t.booking.booked);
  expect(
    mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[2],
  ).toMatchObject({
    kind: 'package',
    invoice: { source: 'whatsapp', messageId: MESSAGE },
  });
  expect(uploadInvoice).not.toHaveBeenCalled();
  expect(client.getQueryData(['leads', 'a1'])).toMatchObject({ status: 'converted' });
});

test('WhatsApp no longer has the file (410 media_expired): back to «الفاتورة» to pick another', async () => {
  await renderWithQuery(<BookTrialScreen />, createTestClientWithLead());
  await walkPackageToInvoice();
  await press(t.booking.invoice.fromChat);
  await fireEvent.press(await screen.findByText('تحويل بنكي'));
  await press(t.booking.next);
  mockApi.onWrite(() => Promise.reject(new ApiError(410, { code: 'media_expired' })));
  await press(t.booking.submit);
  expect(await screen.findByText(t.booking.error.media_expired)).toBeTruthy();
  await press(t.booking.invoice.replace);
  expect(await screen.findByText(t.booking.invoice.hint)).toBeTruthy();
});

function createTestClientWithLead() {
  const client = createTestQueryClient();
  client.setQueryData(LEADS_KEY, cachedList([{ ...huda, status: 'trial_done' }]));
  return client;
}

import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { fakeNow } from '@/test/fake-now';
import { mockCall } from '@ab/testing/mock-call';
import { pickReceipt } from '@/core/lib/receipts/receipt';
import { uploadInvoice } from '@/booking/invoice/invoice-upload';
import { booked, SUN_17 } from '@/booking/testing/fixtures';
import { SAMI_ID } from '@/booking/testing/group';
import { addSami, duplicate, isStudentsRead, KEPT_ID, studentsAnswer } from '@/booking/testing/group-flow';
import { fakeBookingApi, PHOTO, walkPackageToInvoice } from '@/booking/testing/test-utils';
import { BookTrialScreen } from './BookTrialScreen';

const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/core/lib/receipts/receipt', () => ({ pickReceipt: jest.fn() }));
jest.mock('@/booking/invoice/invoice-upload', () => ({ uploadInvoice: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ leadId: 'a1', phone: '+966552147730', name: 'هدى', mode: 'subscribe' }),
}));

const CHAT = '+966552147730';
const send = jest.fn();
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
type Body = Record<string, unknown> & { clientRequestId?: unknown };
const bodies = () => mockApi.writes().map((w) => w.body as Body);

beforeEach(() => {
  fakeNow(new Date('2026-10-02T06:00:00Z'));
  jest.clearAllMocks();
  send.mockReset();
  jest.mocked(uploadInvoice).mockReset();
  mockApi.clear();
  const api = fakeBookingApi();
  mockApi.onRead(({ path }) =>
    isStudentsRead(path) ? Promise.resolve(studentsAnswer(CHAT)) : api.fetch(path),
  );
  mockApi.onWrite(() => send());
  send.mockRejectedValueOnce(duplicate).mockResolvedValueOnce(booked(SUN_17));
  jest.mocked(pickReceipt).mockResolvedValue(PHOTO);
  jest.mocked(uploadInvoice).mockResolvedValueOnce('req/first.jpg').mockResolvedValueOnce('req/sami.jpg');
});
afterEach(() => jest.useRealTimers());

async function toDuplicate() {
  await renderWithQuery(<BookTrialScreen />, createTestQueryClient());
  await walkPackageToInvoice();
  await press(t.booking.mobile.takePhoto);
  await press(t.booking.next);
  await press(t.booking.submit);
  expect(await screen.findByText(t.students.duplicateTitle)).toBeTruthy();
  expect(screen.getByText(t.booking.groupHint)).toBeTruthy();
}

test('a paid group of two families waits for the other family’s invoice, then books both', async () => {
  await toDuplicate();
  await addSami();
  expect(screen.queryByText('سارة')).toBeNull();
  expect(screen.getByText(`${t.booking.otherFamily} · أم سامي`)).toBeTruthy();
  expect(screen.getByText(t.booking.invoice.eachFamily)).toBeTruthy();

  await press(t.booking.bookExisting);
  expect(await screen.findByText(t.booking.error.invoice_family_missing)).toBeTruthy();
  expect(bodies()).toHaveLength(1);

  await press(t.booking.mobile.takePhoto);
  expect(screen.queryByText(t.booking.error.invoice_family_missing)).toBeNull();
  await press(t.booking.bookExisting);
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  expect(bodies()[1]).toMatchObject({
    kind: 'package',
    studentIds: [KEPT_ID, SAMI_ID],
    invoice: { source: 'upload', path: 'req/first.jpg' },
    familyInvoices: [{ studentId: SAMI_ID, invoice: { source: 'upload', path: 'req/sami.jpg' } }],
    clientRequestId: bodies()[0]?.clientRequestId,
  });
});

test('the child on file alone books exactly as before: no family invoice asked or sent', async () => {
  await toDuplicate();
  expect(screen.queryByText(t.booking.invoice.eachFamily)).toBeNull();
  await press(t.booking.bookExisting);
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  expect(bodies()[1]).toMatchObject({ studentIds: [KEPT_ID] });
  expect(bodies()[1]).not.toHaveProperty('familyInvoices');
});

test('a student taken out again takes the family’s invoice with them', async () => {
  await toDuplicate();
  await addSami();
  await press(t.booking.mobile.takePhoto);
  await press(`${t.booking.removeFromLesson} — سامي`);
  expect(screen.queryByText(t.booking.invoice.eachFamily)).toBeNull();
  await press(t.booking.bookExisting);
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
  expect(bodies()[1]).toMatchObject({ studentIds: [KEPT_ID] });
  expect(bodies()[1]).not.toHaveProperty('familyInvoices');
});

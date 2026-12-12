import { fireEvent, screen } from '@testing-library/react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { createTestQueryClient, renderWithQuery } from '@/test/query';
import { fakeNow } from '@/test/fake-now';
import { mockCall } from '@ab/testing/mock-call';
import { pickReceipt } from '@/core/lib/receipts/receipt';
import { uploadInvoice } from '@/booking/invoice/invoice-upload';
import { booked, SUN_17 } from '@/booking/testing/fixtures';
import { SAMI_ID } from '@/booking/testing/group';
import { addSami, duplicate, isStudentsRead, studentsAnswer } from '@/booking/testing/group-flow';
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
  useLocalSearchParams: () => ({
    leadId: 'a1',
    phone: '+966552147730',
    name: 'هدى',
    mode: 'subscribe',
  }),
}));

const CHAT = '+966552147730';
const send = jest.fn();
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));
const refused = new ApiError(400, {
  code: 'invoice_path',
  message: 'invoice_path',
  studentId: SAMI_ID,
});
const line = t.booking.error.invoice_path;

beforeEach(() => {
  fakeNow(new Date('2026-10-02T06:00:00Z'));
  jest.clearAllMocks();
  mockApi.clear();
  const api = fakeBookingApi();
  mockApi.onRead(({ path }) =>
    isStudentsRead(path) ? Promise.resolve(studentsAnswer(CHAT)) : api.fetch(path),
  );
  mockApi.onWrite(() => send());
  send.mockReset().mockRejectedValueOnce(duplicate).mockRejectedValueOnce(refused);
  send.mockResolvedValueOnce(booked(SUN_17));
  jest.mocked(pickReceipt).mockResolvedValue(PHOTO);
  jest.mocked(uploadInvoice).mockReset().mockResolvedValueOnce('req/first.jpg');
  jest
    .mocked(uploadInvoice)
    .mockResolvedValueOnce('req/sami.jpg')
    .mockResolvedValue('req/sami2.jpg');
});
afterEach(() => jest.useRealTimers());

test('another family’s refused file is fixed beside its receipt, not on the first one’s step', async () => {
  await renderWithQuery(<BookTrialScreen />, createTestQueryClient());
  await walkPackageToInvoice();
  await press(t.booking.mobile.takePhoto);
  await press(t.booking.next);
  await press(t.booking.submit);
  await addSami();
  await press(t.booking.mobile.takePhoto);
  await press(t.booking.bookExisting);

  expect(await screen.findAllByText(line)).toHaveLength(2);
  expect(screen.queryByRole('button', { name: t.booking.invoice.replace })).toBeNull();
  await press(t.payments.mobile.retake);
  expect(screen.queryByText(line)).toBeNull();
  await press(t.booking.submit);
  expect(await screen.findByText(t.booking.booked)).toBeTruthy();
});

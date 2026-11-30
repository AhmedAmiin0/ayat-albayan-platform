import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { pickReceipt } from '@/core/lib/receipts/receipt';
import { renderWithQuery } from '@/test/query';
import { BookTrialScreen } from './BookTrialScreen';
import { booked, maryam, slot, SUN_17, THU_18 } from '@/booking/testing/fixtures';
import { uploadInvoice } from '@/booking/invoice/invoice-upload';
import { fakeBookingApi, PHOTO } from '@/booking/testing/test-utils';
import { fakeNow } from '@/test/fake-now';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const mockApiFetch = jest.fn();
const mockApiSend = jest.fn();
const mockApi = mockCall();
mockApi.onRead(byPath((mockPath: string) => mockApiFetch(mockPath)));
mockApi.onWrite(bySend((...mockArgs: unknown[]) => mockApiSend(...mockArgs)));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
jest.mock('@/core/lib/receipts/receipt', () => ({ pickReceipt: jest.fn() }));
jest.mock('@/booking/invoice/invoice-upload', () => ({ uploadInvoice: jest.fn() }));
const mockReplace = jest.fn();
// The chat's subscribe action passes the lead's id, number, WhatsApp name and package mode.
jest.mock('expo-router', () => ({
  router: {
    back: jest.fn(),
    canGoBack: () => true,
    push: jest.fn(),
    replace: (h: unknown) => mockReplace(h),
  },
  useLocalSearchParams: () => ({
    leadId: 'a1',
    phone: '+966552147730',
    name: 'هدى سالم',
    mode: 'subscribe',
  }),
}));

const press = async (role: 'button' | 'radio', name: string) =>
  fireEvent.press(await screen.findByRole(role, { name }));

// The picked lessons (from Sunday 4 Oct 2026) lie ahead: «now» is Friday 2 Oct.
beforeEach(() => {
  fakeNow(new Date('2026-10-02T06:00:00Z'));
  jest.clearAllMocks();
  mockApi.clear();
  const booking = fakeBookingApi();
  booking.api.slots = [slot(SUN_17), slot(THU_18)];
  mockApiFetch.mockImplementation(booking.fetch);
  jest.mocked(pickReceipt).mockResolvedValue(PHOTO);
  jest.mocked(uploadInvoice).mockResolvedValue('req/0b1c.jpg');
});
afterEach(() => jest.useRealTimers());

test('«حلقة تجريبية مجانية فقط» is a type here: no package step, no invoice, free', async () => {
  await renderWithQuery(<BookTrialScreen />);
  await press('radio', t.booking.kind.trial);
  expect(screen.getByText('خطوة 1 من 4 · الطالب')).toBeTruthy();
  expect(screen.getByRole('header', { name: t.booking.trialTitle })).toBeTruthy();
  // A trial takes the duration on the first step, 45 by default.
  expect(screen.getByRole('radio', { name: t.enums.duration['45'], checked: true })).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText(t.leads.studentName), 'يوسف');
  await press('button', t.booking.next);
  await fireEvent.press(await screen.findByText(maryam.display_name_ar));
  await press('button', '17:00');
  expect(screen.getByText(t.booking.trialFree)).toBeTruthy();

  mockApiSend.mockResolvedValue(booked(SUN_17));
  await press('button', t.booking.submit);
  await screen.findByText(t.booking.booked);
  expect(mockApiSend.mock.calls[0]?.[2]).toMatchObject({
    kind: 'trial',
    package: 'trial',
    byday: [0],
  });
  expect(mockApiSend.mock.calls[0]?.[2]).not.toHaveProperty('invoice');
  expect(uploadInvoice).not.toHaveBeenCalled();
});

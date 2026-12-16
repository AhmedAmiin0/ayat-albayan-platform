import { fireEvent, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { pickReceipt } from '@/core/lib/receipts/receipt';
import { renderWithQuery } from '@/test/query';
import { mockCall } from '@ab/testing/mock-call';
import { uploadInvoice } from '@/booking/invoice/invoice-upload';
import { FamilyInvoiceField } from '@/booking/group/GroupPanel/FamilyInvoices/FamilyInvoiceField';
import { UPLOADED } from '@/booking/testing/fixtures';
import { MOTHER_SAMI, sami } from '@/booking/testing/group';
import { PHOTO, PREVIEW } from '@/booking/testing/test-utils';

jest.mock('@/core/lib/receipts/receipt', () => ({ pickReceipt: jest.fn() }));
jest.mock('@/booking/invoice/invoice-upload', () => ({ uploadInvoice: jest.fn() }));
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const REQ = '99999999-9999-4999-8999-999999999999';
const MEDIA = '/threads/%2B966552000001/media';
const MESSAGE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const family = { phone: MOTHER_SAMI, guardianName: sami.guardianName, studentId: sami.id };
const label = t.booking.invoice.familyLabel.replace('{name}', sami.guardianName);
const press = async (name: string) => fireEvent.press(await screen.findByRole('button', { name }));

async function field(value = null as typeof UPLOADED | null) {
  const onChange = jest.fn();
  const props = { requestId: REQ, family, value, refused: null, onChange };
  await renderWithQuery(<FamilyInvoiceField {...props} />);
  return onChange;
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(pickReceipt).mockResolvedValue(PHOTO);
  jest.mocked(uploadInvoice).mockResolvedValue('req/f1.jpg');
});

test('named by the family’s guardian, required; a photo uploads under the booking’s request id', async () => {
  const onChange = await field();
  expect(screen.getByText(`${label} *`)).toBeTruthy();
  await press(t.booking.mobile.takePhoto);
  expect(uploadInvoice).toHaveBeenCalledWith(REQ, PHOTO);
  expect(onChange).toHaveBeenCalledWith({ source: 'upload', path: 'req/f1.jpg', mime: 'image/jpeg', uri: PHOTO.uri });
});

test('«من المحادثة» reads that family’s own chat, not the booking chat', async () => {
  const media = [{ message_id: MESSAGE, created_at: '2026-10-02T10:00:00.000Z', mime: 'application/pdf', caption: 'حوالة', expired: false }];
  mockApi.onRead(({ path }) => Promise.resolve(path === MEDIA ? media : null));
  const onChange = await field();
  await press(t.booking.invoice.fromChat);
  await fireEvent.press(await screen.findByText('حوالة'));
  expect(mockApi.reads()).toContainEqual({ method: 'GET', path: MEDIA });
  expect(onChange).toHaveBeenCalledWith({ source: 'whatsapp', messageId: MESSAGE, mime: 'application/pdf', uri: null });
  expect(await screen.findByText(`${label} *`)).toBeTruthy();
});

test('a picked invoice shows and can be removed', async () => {
  const onChange = await field(UPLOADED);
  expect(screen.getByLabelText(PREVIEW)).toBeTruthy();
  await press(t.booking.invoice.remove);
  expect(onChange).toHaveBeenCalledWith(null);
});

test('a failed upload says so and retries the same photo', async () => {
  jest.mocked(uploadInvoice).mockRejectedValueOnce(new Error('mime'));
  await field();
  await press(t.booking.mobile.takePhoto);
  expect(await screen.findByText(t.booking.mobile.invoiceUploadFailed)).toBeTruthy();
  await press(t.booking.mobile.retryUpload);
  expect(uploadInvoice).toHaveBeenLastCalledWith(REQ, PHOTO);
  expect(pickReceipt).toHaveBeenCalledTimes(1);
});

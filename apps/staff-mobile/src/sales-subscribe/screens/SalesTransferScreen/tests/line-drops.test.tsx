import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { t } from '@ab/mobile-kit';
import { z } from 'zod';
import { mockCall } from '@ab/testing/mock-call';
import { salesKeys } from '@/core/lib/keys';
import {
  familyOf,
  kid,
  openSub,
  PHONE,
  salesPayment,
  SUB,
} from '@/sales-subscribe/testing/fixtures';
import { SalesTransferScreen } from '@/sales-subscribe/screens/SalesTransferScreen/SalesTransferScreen';
import { renderWithQuery } from '@/test/query';

// The save and the re-read after it fail together: an error page in place of the form would lose
// what was typed and its clientRequestId, and a second press would be a second payment.
const mockApi = mockCall();
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));
const mockUpload = jest.fn();
jest.mock('@ab/mobile-kit/lib/http/supabase', () => ({
  supabase: { storage: { from: () => ({ uploadToSignedUrl: mockUpload }) } },
}));
jest.mock('expo-image-picker', () => ({ launchImageLibraryAsync: jest.fn() }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), canGoBack: () => true, replace: jest.fn() },
  useLocalSearchParams: () => ({ phone: '+966501112223' }),
}));

const m = t.salesMoney;
const sentId = z.object({ clientRequestId: z.uuid() });
const line = { up: true };
const overTheLine = <T,>(answer: T): T => {
  if (!line.up) throw new TypeError('Network request failed');
  return answer;
};
const posts = () => mockApi.writes().filter((w) => w.path === '/sales/payments');
const requestIds = () => posts().map((w) => sentId.parse(w.body).clientRequestId);
const signed = {
  bucket: 'receipts',
  path: `${SUB}/9f.jpg`,
  token: 'tok',
  signed_url: 'http://x/sign',
};
const slip = {
  uri: 'file:///cache/slip.jpg',
  width: 900,
  height: 1200,
  base64: 'aGVsbG8=',
  mimeType: 'image/jpeg',
};
const save = () => fireEvent.press(screen.getByRole('button', { name: m.saveTransfer }));

beforeEach(() => {
  mockApi.reset();
  line.up = true;
  mockApi.onRead(() => overTheLine(familyOf(kid({ open: [openSub()] }))));
  mockApi.onWrite(({ path }) =>
    path === '/sales/payments' ? overTheLine({ ...salesPayment(), amount: 100 }) : signed,
  );
  mockUpload.mockReset().mockResolvedValue({ data: { path: signed.path }, error: null });
  const picked = { canceled: false as const, assets: [slip] };
  jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(picked);
});

test('the line drops during the save: amount, slip and note stay, the second press sends the same id', async () => {
  const { client } = await renderWithQuery(<SalesTransferScreen />);
  await fireEvent.changeText(await screen.findByLabelText(t.payments.amount), '100');
  await fireEvent.changeText(screen.getByLabelText(m.note), 'من الأب');
  await fireEvent.press(screen.getByRole('button', { name: m.receiptLibrary }));
  const slipName = m.attachmentN.replace('{n}', '1');
  expect(await screen.findByText(slipName)).toBeTruthy();
  line.up = false;
  await save();
  await waitFor(() => expect(client.getQueryState(salesKeys.family(PHONE))?.status).toBe('error'));
  expect(await screen.findByText(t.payments.mobile.offline)).toBeTruthy();
  expect(screen.getByLabelText(t.payments.amount)).toHaveProp('value', '100');
  expect(screen.getByLabelText(m.note)).toHaveProp('value', 'من الأب');
  expect(screen.getByText(slipName)).toBeTruthy();
  line.up = true;
  await save();
  expect(await screen.findByText(m.becameSubscribed)).toBeTruthy();
  const entry = { subscriptionId: SUB, amount: 100, note: 'من الأب', attachments: [signed.path] };
  const same = { ...entry, clientRequestId: requestIds()[0] };
  expect(posts()).toMatchObject([{ body: same }, { body: same }]);
  expect(mockUpload).toHaveBeenCalledTimes(1);
});

test('no line on the first look: the error page, and its button reads again', async () => {
  line.up = false;
  await renderWithQuery(<SalesTransferScreen />);
  const again = await screen.findByRole('button', { name: t.mobile.retry });
  expect(screen.queryByLabelText(t.payments.amount)).toBeNull();
  line.up = true;
  await fireEvent.press(again);
  expect(await screen.findByLabelText(t.payments.amount)).toBeTruthy();
});

test('the line drops before anything is entered: the error page, not an older list', async () => {
  const { client } = await renderWithQuery(<SalesTransferScreen />);
  expect(await screen.findByLabelText(t.payments.amount)).toBeTruthy();
  line.up = false;
  await client.refetchQueries({ queryKey: salesKeys.family(PHONE) });
  expect(await screen.findByRole('button', { name: t.mobile.retry })).toBeTruthy();
  expect(screen.queryByLabelText(t.payments.amount)).toBeNull();
});

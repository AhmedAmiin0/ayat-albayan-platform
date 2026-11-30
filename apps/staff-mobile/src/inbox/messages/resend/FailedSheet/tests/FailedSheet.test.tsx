import type { MessageView } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react-native';
import { Linking } from 'react-native';
import { ApiError, t } from '@ab/mobile-kit';
import { renderWithQuery } from '@/test/query';
import { failed, PHONE } from '@/inbox/shared/thread-fixtures';
import { FailedSheet } from '@/inbox/messages/resend/FailedSheet/FailedSheet';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
mockApi.onRead(async () => ({}));
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const onClose = jest.fn();
const onError = jest.fn();
const why = (code: string) =>
  t.messages.errorLine.replace(
    '{reason}',
    (t.messages.errors as Record<string, string>)[code] ?? '',
  );

async function sheet(m: MessageView | null) {
  await renderWithQuery(
    <FailedSheet phone={PHONE} message={m} onClose={onClose} onError={onError} />,
  );
  return within(screen.getByTestId('failed-sheet'));
}

beforeEach(() => {
  mockApi.reset('write');
  onClose.mockReset();
  onError.mockReset();
  jest.restoreAllMocks();
});

test('131042 (WhatsApp Business payment): the honest reason, sending it by hand, never a retry that cannot work', async () => {
  const s = await sheet({ ...failed, error_code: '131042' });
  expect(
    within(screen.getByTestId('failed-sheet')).getByLabelText(t.messages.failedMenu),
  ).toBeTruthy();
  expect(s.getByText(why('131042'))).toBeTruthy();
  expect(s.queryByRole('button', { name: t.messages.retry })).toBeNull();
  expect(s.getByRole('button', { name: t.messages.clickToChat })).toBeTruthy();
  await fireEvent.press(s.getByRole('button', { name: t.common.cancel }));
  expect(onClose).toHaveBeenCalledTimes(1);
});

test('131056 (too many to one number): «حاول مرة أخرى» first, closes, and puts it back in the queue', async () => {
  mockApi.onWrite(() => ({ ...failed, status: 'queued', error_code: null }));
  const s = await sheet({ ...failed, error_code: '131056' });
  const labels = [
    ['retry', t.messages.retry],
    ['hand', t.messages.clickToChat],
  ] as const;
  const kind = (b: ReturnType<typeof s.getByRole>) =>
    labels.find(([, text]) => within(b).queryByText(text))?.[0] ?? 'cancel';
  expect(s.getAllByRole('button').map(kind)).toEqual(['retry', 'hand', 'cancel']);
  await fireEvent.press(s.getByRole('button', { name: t.messages.retry }));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: `/messages/${failed.id}/retry`,
    body: undefined,
  });
});

test('by hand: the server holds the row first, then WhatsApp opens (after the sheet closed)', async () => {
  const openUrl = jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  const row = { ...failed, id: 'd4444444-4444-4444-8444-444444444444' };
  mockApi.onWrite(() => ({ ...row, error_code: 'handed_off' }));
  const s = await sheet(row);
  await fireEvent.press(s.getByRole('button', { name: t.messages.clickToChat }));
  expect(onClose).toHaveBeenCalledTimes(1);
  expect(mockApi.writes()).toContainEqual({
    method: 'POST',
    path: `/messages/${row.id}/hand-off`,
    body: undefined,
  });
  await waitFor(() => expect(openUrl).toHaveBeenCalledWith(row.click_to_chat));
});

test('refused: «تُرسل الآن» when the sender claimed it (409 not_manual), else the plain error, in the chat notice', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'not_manual' })));
  const s = await sheet(failed);
  await fireEvent.press(s.getByRole('button', { name: t.messages.clickToChat }));
  await waitFor(() => expect(onError).toHaveBeenCalledWith(t.messages.alreadySending));
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'not_retryable' })));
  await fireEvent.press(s.getByRole('button', { name: t.messages.retry }));
  await waitFor(() => expect(onError).toHaveBeenLastCalledWith(t.common.error));
});

test('a queued row with a wa.me link: no reason line, only sending it by hand; null draws nothing', async () => {
  const s = await sheet({ ...failed, status: 'queued', error_code: null });
  expect(s.queryByText(new RegExp(t.messages.errorLine.replace(' {reason}', '')))).toBeNull();
  expect(s.queryByRole('button', { name: t.messages.retry })).toBeNull();
  expect(s.getByRole('button', { name: t.messages.clickToChat })).toBeTruthy();
  await renderWithQuery(
    <FailedSheet phone={PHONE} message={null} onClose={onClose} onError={onError} />,
  );
  expect(screen.queryByTestId('failed-sheet')).toBeNull();
});

test('a queued row held by a refused token (190): the sheet says why it waits, still no retry', async () => {
  const s = await sheet({ ...failed, status: 'queued', error_code: '190' });
  expect(s.getByText(why('190'))).toBeTruthy();
  expect(s.queryByRole('button', { name: t.messages.retry })).toBeNull();
});

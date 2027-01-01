import { ApiError } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { PHONE, uid } from '@/inbox/shared/thread-fixtures';
import { busyButton, button, cacheOf, forget, readChat, say, show } from './save-number.testing';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const OTHER = '+966500000001';
const never = () => new Promise<never>(() => undefined);
const noAnswer = () => Promise.reject(new TypeError('Network request failed'));
const offers = () => screen.queryAllByRole('button').length;

beforeEach(() => {
  mockApi.reset();
  forget();
});

test.each([
  ['a refusal, and the re-read hangs', new ApiError(409, { code: 'own_number' }), never],
  ['no answer, and the re-read fails too', new TypeError('Network request failed'), noAnswer],
])('%s: the button is back at once', async (_when, error, reread) => {
  mockApi.onWrite(() => Promise.reject(error));
  await show(cacheOf());
  readChat.mockImplementation(reread);
  await fireEvent.press(button());
  await waitFor(() => expect(readChat).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(button()).toBeEnabled());
});

test.each([
  ['hangs', never],
  ['fails', noAnswer],
])('saved, and the re-read %s: the button goes and is not offered again', async (_how, reread) => {
  mockApi.onWrite(async () => ({ lead_id: uid('a1'), created: true }));
  const client = await show(cacheOf());
  readChat.mockImplementation(reread);
  await fireEvent.press(button());
  await waitFor(() => expect(readChat).toHaveBeenCalledTimes(1));
  // The query cache tells its screens on a timer, so one act tick may not see the button go.
  await waitFor(() => expect(offers()).toBe(0));
  expect(say).toHaveBeenLastCalledWith({ text: t.inbox.saveNumber.done });
  await screen.unmount();
  await show(cacheOf(), { client });
  expect(offers()).toBe(0);
});

test('while one chat saves, the button of the next says what it does and can be pressed', async () => {
  mockApi.onWrite(never);
  const client = await show(cacheOf());
  await fireEvent.press(button());
  await busyButton();
  await screen.unmount();
  await show(cacheOf({ phone_e164: OTHER }), { client, phone: OTHER });
  expect(button()).toBeEnabled();
  await fireEvent.press(button());
  await busyButton();
  const saved = [PHONE, OTHER].map((phone) => `/threads/${encodeURIComponent(phone)}/lead`);
  expect(mockApi.writes().map((w) => w.path)).toEqual(saved);
});

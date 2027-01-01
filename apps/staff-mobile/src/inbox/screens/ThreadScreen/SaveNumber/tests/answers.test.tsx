import { ApiError } from '@ab/client-core';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { mockCall } from '@ab/testing/mock-call';
import { uid } from '@/inbox/shared/thread-fixtures';
import { button, cacheOf, forget, say, show } from './save-number.testing';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

const S = t.inbox.saveNumber;
const refused = (status: number, code: string) => new ApiError(status, { code });
const said = (text: string) => waitFor(() => expect(say).toHaveBeenLastCalledWith({ text }));

beforeEach(() => {
  mockApi.reset();
  forget();
});

test.each([
  ['saved now', true, S.done],
  ['saved before, by whoever', false, S.already],
])('%s: the chat says it, and the button goes', async (_when, created, text) => {
  mockApi.onWrite(async () => ({ lead_id: uid('a1'), created }));
  await show(cacheOf());
  await fireEvent.press(button());
  await said(text);
  await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
});

const COMMON = t.common.error;
test.each<[string, Error, string]>([
  ['thread_not_found', refused(404, 'thread_not_found'), S.errors.thread_not_found],
  ['own_number', refused(409, 'own_number'), S.errors.own_number],
  ['family_number', refused(409, 'family_number'), S.errors.family_number],
  ['teacher_number', refused(409, 'teacher_number'), S.errors.teacher_number],
  ['not_a_customer', refused(409, 'not_a_customer'), S.errors.not_a_customer],
  ['no words of its own: 403', refused(403, 'save_number_forbidden'), COMMON],
  ['no words of its own: 400', refused(400, 'invalid_phone'), COMMON],
  ['the server failed', new ApiError(500, null), COMMON],
  ['no answer', new TypeError('Network request failed'), COMMON],
])('%s: the chat says why, and the button is back', async (_why, error, text) => {
  mockApi.onWrite(() => Promise.reject(error));
  await show(cacheOf());
  await fireEvent.press(button());
  await said(text);
  await waitFor(() => expect(button()).toBeEnabled());
});

test('a new press takes the last refusal off the chat before it asks again', async () => {
  mockApi.onWrite(() => Promise.reject(refused(409, 'own_number')));
  await show(cacheOf());
  await fireEvent.press(button());
  await said(S.errors.own_number);
  mockApi.onWrite(() => new Promise(() => undefined));
  await waitFor(() => expect(button()).toBeEnabled());
  await fireEvent.press(button());
  await waitFor(() => expect(say).toHaveBeenLastCalledWith(null));
});

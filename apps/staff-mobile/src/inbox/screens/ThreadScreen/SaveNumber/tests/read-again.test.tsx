import { ApiError, crmInboxKeys } from '@ab/client-core';
import { fireEvent, waitFor } from '@testing-library/react-native';
import { mockCall } from '@ab/testing/mock-call';
import { leadKeys, threadKeys } from '@/core/lib/keys';
import { PHONE, uid } from '@/inbox/shared/thread-fixtures';
import { button, cacheOf, forget, readChat, show } from './save-number.testing';

const mockApi = mockCall({ strict: true });
jest.mock('@ab/mobile-kit/lib/http/api', () => ({
  ...jest.requireActual('@ab/mobile-kit/lib/http/api'),
  call: (request: unknown) => mockApi.call(request),
}));

/** Everything on screen that a new lead changes, by what the person calls it. */
const SHOWN: Record<string, readonly unknown[]> = {
  'the chats list': threadKeys.list({ search: '', unread: false }),
  'the unread badge': threadKeys.navCount,
  "the chat's lead": leadKeys.byPhone(PHONE),
  'the leads list': [...leadKeys.lists, { status: 'new' }],
  "the gated chat's state, with the lead's owner": crmInboxKeys.state('c-1'),
  'the gated chats list': crmInboxKeys.list({ tab: 'mine', limit: 30 }),
};

beforeEach(() => {
  mockApi.reset();
  forget();
});

test.each<[string, () => Promise<unknown>]>([
  ['a save', async () => ({ lead_id: uid('a1'), created: true })],
  ['a refusal', () => Promise.reject(new ApiError(409, { code: 'family_number' }))],
  ['no answer', () => Promise.reject(new TypeError('Network request failed'))],
])('%s: the chat is read again, and all that shows it or its lead', async (_what, answer) => {
  mockApi.onWrite(answer);
  const client = await show(cacheOf());
  Object.values(SHOWN).forEach((key) => client.setQueryData(key, null));
  await fireEvent.press(button());
  await waitFor(() => expect(readChat).toHaveBeenCalledTimes(1));
  const names = Object.keys(SHOWN).filter(
    (name) => !client.getQueryState(SHOWN[name] ?? [])?.isInvalidated,
  );
  expect(names).toEqual([]);
});

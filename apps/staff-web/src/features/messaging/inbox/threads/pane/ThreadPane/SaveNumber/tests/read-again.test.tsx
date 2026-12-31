import { crmInboxKeys } from '@ab/client-core';
import { waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@ab/web-kit';
import { navCountKey } from '@/components/shell/nav/nav-count.keys';
import { inboxLeadKeys, threadKeys } from '@/features/messaging/inbox/api/keys';
import { PHONE } from '@/features/messaging/inbox/testing/inbox-fixture';
import { leadKeys } from '@/features/sales/keys';
import { forget, mockApi, open, press, readChat, willFail, willSave } from './save-number-harness';

vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

/** Everything on screen that a new lead changes, by what the person calls it. */
const SHOWN: Record<string, readonly unknown[]> = {
  'the chats list': threadKeys.list('page=1'),
  'the unread badge': threadKeys.navCount,
  "the chat's lead": inboxLeadKeys.byPhone(PHONE),
  'the leads list': leadKeys.list({ page: 1 }),
  'the new-leads badge': navCountKey('leads', '/leads?status=new&page=1&pageSize=1'),
  "the gated chat's state, with the lead's owner": crmInboxKeys.state('c-1'),
  'the gated chats list': crmInboxKeys.list({ tab: 'mine', limit: 30 }),
};

afterEach(forget);

describe('what is read again after a press', () => {
  it.each([
    ['a save', () => willSave(true)],
    ['a refusal', () => willFail(new ApiError(409, { code: 'family_number' }))],
    ['no answer', () => willFail(new TypeError('Failed to fetch'))],
  ])('%s: the chat, and all that shows it or its lead', async (_label, answer) => {
    const client = await open();
    Object.values(SHOWN).forEach((key) => client.setQueryData(key, 'cached'));
    answer();
    await press();
    await waitFor(() => expect(readChat).toHaveBeenCalledTimes(2));
    const fresh = Object.entries(SHOWN).filter(
      ([, key]) => !client.getQueryState(key)?.isInvalidated,
    );
    expect(fresh.map(([name]) => name)).toEqual([]);
  });
});

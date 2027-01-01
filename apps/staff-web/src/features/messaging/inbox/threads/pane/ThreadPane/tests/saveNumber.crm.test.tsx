import type { CrmInboxState } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { SETTINGS } from '@/test/settings-fixture';
import {
  detail,
  message,
  PHONE,
  THREAD_LEAD_ID,
} from '@/features/messaging/inbox/testing/inbox-fixture';
import { SAVED, UNSAVED } from '@/features/messaging/inbox/testing/unsaved-fixture';
import { ADMIN_KEYS, renderCrm } from '@/features/messaging/inbox/threads/crm/testing/crm-harness';
import { ThreadPane } from '@/features/messaging/inbox/threads/pane/ThreadPane';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const ID = 'c1000000-0000-4000-8000-000000000001';
const NOW = '2026-12-18T08:00:00.000Z';
const CHAT = '/threads/%2B966501234567';
const STATE = `/crm/inbox/conversations/${ID}`;
const OWNER = { id: 'b1000000-0000-4000-8000-000000000003', name: 'هند' };
const W = t.inbox.saveNumber;
const S = t.crm.inbox;

const stateOf = (lead_owner: CrmInboxState['lead_owner']): CrmInboxState => ({
  conversation_id: ID,
  status: 'open',
  assignee: null,
  snoozed_until: null,
  viewers: [],
  lead_owner,
});

/** The chat with the CRM section on; once saved, the API names the person who saved it. */
async function open() {
  const ours = message({ direction: 'outbound', status: 'sent', lead_id: null });
  mockApi.answer('GET', CHAT, detail([ours], UNSAVED));
  mockApi.answer('GET', STATE, stateOf(null));
  mockApi.answer('GET', `${STATE}/notes`, { items: [] });
  mockApi.answer('GET', '/messaging/templates', []);
  mockApi.answer('GET', '/settings', SETTINGS);
  mockApi.onWrite(({ path }) => {
    if (path !== `${CHAT}/lead`) return undefined;
    mockApi.answer('GET', CHAT, detail([ours], SAVED));
    mockApi.answer('GET', STATE, stateOf(OWNER));
    return { lead_id: THREAD_LEAD_ID, created: true };
  });
  const scope = { opened: { thread: PHONE, id: ID, serverNow: NOW } };
  renderCrm(<ThreadPane phone={PHONE} listSearch={{ page: 1 }} />, {
    role: 'sales',
    keys: ADMIN_KEYS,
    scope,
  });
  return screen.findByRole('group', { name: S.actions.assignTitle });
}

const follows = (a: Element, b: Element): boolean =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) > 0;

afterEach(() => mockApi.reset());

describe('saving the number with the CRM section on', () => {
  it('the button keeps its place in the header: above the bar, which is above the messages', async () => {
    const bar = await open();
    const save = screen.getByRole('button', { name: W.action });
    const log = screen.getByRole('log', { name: t.messages.log });
    expect(save.closest('header')).toBeTruthy();
    expect([follows(save, bar), follows(bar, log)]).toEqual([true, true]);
  });

  it('after it the panel names the person who owns the lead, with the chat still open', async () => {
    await open();
    const owner = S.screen.leadOwner.replace('{name}', OWNER.name);
    expect(screen.queryByText(owner)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: W.action }));
    expect(await screen.findByText(owner)).toBeTruthy();
  });
});

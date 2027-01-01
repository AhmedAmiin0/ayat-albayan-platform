import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../../core/http';
import { crmInboxCalls } from '../crm-inbox-api';

const ID = 'c0000000-0000-4000-8000-0000000000c1';
const P = 'a0000000-0000-4000-8000-000000000002';
const AT = '2026-12-18T08:00:00.000Z';
const STATE = {
  conversation_id: ID,
  status: 'open',
  assignee: null,
  snoozed_until: null,
  viewers: [],
  lead_owner: null,
};

const answering = (answer: unknown) => {
  const request = vi.fn(async () => answer);
  return { calls: crmInboxCalls(callWith({ request })), request };
};
const asked = (request: ReturnType<typeof vi.fn>) => request.mock.calls.map(([r]) => r);

describe('crm inbox calls: each route with its body', () => {
  it('the list carries its filters and cursor in the query', async () => {
    const { calls, request } = answering({ items: [], next_cursor: null, server_now: AT });
    await calls.list({ tab: 'mine', limit: 20, cursor: 'abc' });
    expect(asked(request)).toEqual([
      expect.objectContaining({
        method: 'GET',
        path: expect.stringMatching(/^\/crm\/inbox\/conversations\?/),
      }),
    ]);
    expect(asked(request)[0]?.path).toContain('cursor=abc');
  });

  it('a chat is looked up by its thread key under /threads', async () => {
    const { calls, request } = answering({ conversation_id: ID, server_now: AT });
    const found = await calls.conversation('+966500000001');
    expect(found.conversation_id).toBe(ID);
    expect(asked(request)).toEqual([
      expect.objectContaining({ method: 'GET', path: '/threads/%2B966500000001/conversation' }),
    ]);
  });

  it('a preview read carries ?as=, a plain read none', async () => {
    const { calls, request } = answering(STATE);
    await calls.state({ id: ID, as: 'sales' });
    await calls.state({ id: ID });
    expect(asked(request).map((r: { path: string }) => r.path)).toEqual([
      `/crm/inbox/conversations/${ID}?as=sales`,
      `/crm/inbox/conversations/${ID}`,
    ]);
  });

  it('claim, assign and status post to their paths with only their body', async () => {
    const { calls, request } = answering(STATE);
    await calls.claim(ID);
    await calls.assign({ id: ID, profile_id: P });
    await calls.status({ id: ID, change: { action: 'snooze', until: AT } });
    expect(asked(request)).toEqual([
      expect.objectContaining({ method: 'POST', path: `/crm/inbox/conversations/${ID}/claim` }),
      expect.objectContaining({
        path: `/crm/inbox/conversations/${ID}/assign`,
        body: { profile_id: P },
      }),
      expect.objectContaining({
        path: `/crm/inbox/conversations/${ID}/status`,
        body: { action: 'snooze', until: AT },
      }),
    ]);
  });

  it('notes, read, viewing and availability', async () => {
    const note = {
      id: P,
      conversation_id: ID,
      author: { id: P, name: 'س' },
      body: 'x',
      mentions: [],
      created_at: AT,
      edited_at: null,
    };
    const { calls, request } = answering(note);
    await calls.addNote({ id: ID, body: 'x', mentions: [P] });
    expect(asked(request)[0]).toMatchObject({ method: 'POST', body: { body: 'x', mentions: [P] } });
    const empty = answering(undefined);
    await empty.calls.read(ID);
    await empty.calls.viewing(ID);
    expect(asked(empty.request).map((r: { path: string }) => r.path)).toEqual([
      `/crm/inbox/conversations/${ID}/read`,
      `/crm/inbox/conversations/${ID}/viewing`,
    ]);
    const avail = answering({ available: false });
    await avail.calls.availability({ available: false });
    expect(asked(avail.request)[0]).toMatchObject({
      method: 'PUT',
      path: '/crm/inbox/availability',
      body: { available: false },
    });
  });
});

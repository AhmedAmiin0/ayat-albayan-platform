import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmInboxApp,
  ID,
  inboxOn,
  PHONE,
  seesEverything,
  USERS,
  type CrmInboxApp,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

const at = (phone: string) => `/threads/${encodeURIComponent(phone)}/conversation`;
const INSTANT = expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/);

describe('GET /threads/:phone/conversation', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
  });

  it.each(['admin', 'sales'] as const)('%s gets the conversation of the phone', async (token) => {
    const res = await t.call({ method: 'GET', url: at(PHONE), token });
    expect([res.statusCode, res.json()]).toEqual([
      200,
      { conversation_id: ID, server_now: INSTANT },
    ]);
    expect(t.state.idOf).toHaveBeenCalledWith(PHONE);
    const profiles = [USERS[token].id];
    expect(t.inbox.seers).toHaveBeenCalledWith({ id: ID, profiles, asRole: null });
  });

  it('a chat with no conversation yet is null, not a 404', async () => {
    t.state.idOf.mockResolvedValue(null);
    const res = await t.call({ method: 'GET', url: at(PHONE) });
    expect([res.statusCode, res.json().conversation_id]).toEqual([200, null]);
    expect(t.inbox.seers).not.toHaveBeenCalled();
  });

  it('a chat the caller may not see answers the same null', async () => {
    t.inbox.seers.mockResolvedValue(new Set());
    const res = await t.call({ method: 'GET', url: at(PHONE), token: 'sales' });
    expect([res.statusCode, res.json()]).toEqual([
      200,
      { conversation_id: null, server_now: INSTANT },
    ]);
  });

  it('what is no phone is 400 invalid_phone, nothing read', async () => {
    const res = await t.call({ method: 'GET', url: at('hello') });
    expect([res.statusCode, res.json().code]).toEqual([400, 'invalid_phone']);
    expect(t.state.idOf).not.toHaveBeenCalled();
  });
});

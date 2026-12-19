import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmInboxApp,
  ID,
  inboxOn,
  seesEverything,
  USERS,
  type CrmInboxApp,
} from '@/modules/messaging/numbers/crm/inbox/tests/crm-inbox.fakes';

const ONE = `/crm/inbox/conversations/${ID}`;
const AT = '2027-01-01T08:00:00.000Z';
const assign = (profile_id: string | null, token: 'admin' | 'sales' = 'admin') => ({
  method: 'POST' as const,
  url: `${ONE}/assign`,
  token,
  body: { profile_id },
});
const status = (body: object, token: 'admin' | 'teacher' = 'admin') => ({
  method: 'POST' as const,
  url: `${ONE}/status`,
  token,
  body,
});

describe('assign and status', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
    t.inbox.staff.mockImplementation(async (ids: string[]) => new Set(ids));
    t.state.assign.mockResolvedValue(true);
    t.state.setStatus.mockResolvedValue(true);
  });

  it('the admin hands the chat over; audited with before and after', async () => {
    const res = await t.call(assign(USERS.sales.id));
    expect(res.statusCode).toBe(200);
    expect(t.state.assign).toHaveBeenCalledWith({
      id: ID,
      profile: USERS.sales.id,
      by: USERS.admin.id,
    });
    expect(t.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        entity: 'conversations',
        action: 'inbox_assign',
        after: { value: USERS.sales.id },
      }),
    );
  });

  it('null unassigns; a profile that is not staff is 400 invalid_assignee', async () => {
    await t.call(assign(null));
    expect(t.state.assign).toHaveBeenCalledWith(expect.objectContaining({ profile: null }));
    t.inbox.staff.mockResolvedValue(new Set());
    const res = await t.call(assign(USERS.assistant.id));
    expect([res.statusCode, res.json().code]).toEqual([400, 'invalid_assignee']);
  });

  it('sales may not assign (inbox.assign): 403', async () => {
    expect((await t.call(assign(USERS.sales.id, 'sales'))).statusCode).toBe(403);
  });

  it('close, then the compare-and-set on the old status; audited', async () => {
    const res = await t.call(status({ action: 'close' }));
    expect(res.statusCode).toBe(200);
    expect(t.state.setStatus).toHaveBeenCalledWith({
      id: ID,
      from: 'open',
      to: 'closed',
      until: null,
    });
    expect(t.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'inbox_status',
        before: { value: 'open' },
        after: { value: 'closed' },
      }),
    );
  });

  it('a snooze keeps its end; a teacher may close her own chat (inbox.close)', async () => {
    await t.call(status({ action: 'snooze', until: AT }, 'teacher'));
    expect(t.state.setStatus).toHaveBeenCalledWith({
      id: ID,
      from: 'open',
      to: 'snoozed',
      until: AT,
    });
  });

  it('a refused step (reopen an open chat, a snooze in the past) is 409, nothing written', async () => {
    for (const body of [
      { action: 'reopen' },
      { action: 'snooze', until: '2020-01-01T00:00:00.000Z' },
    ]) {
      const res = await t.call(status(body));
      expect([res.statusCode, res.json().code]).toEqual([409, 'status_change_refused']);
    }
    expect(t.state.setStatus).not.toHaveBeenCalled();
    expect(t.audit.record).not.toHaveBeenCalled();
  });

  it('a lost race (the status moved meanwhile) is 409 and not audited', async () => {
    t.state.setStatus.mockResolvedValue(false);
    const res = await t.call(status({ action: 'close' }));
    expect([res.statusCode, res.json().code]).toEqual([409, 'status_change_refused']);
    expect(t.audit.record).not.toHaveBeenCalled();
  });
});

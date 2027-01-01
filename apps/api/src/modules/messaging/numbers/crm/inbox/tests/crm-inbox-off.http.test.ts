import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  crmInboxApp,
  ID,
  inboxOn,
  PHONE,
  seesEverything,
  type CrmInboxApp,
} from './crm-inbox.fakes';

const ONE = `/crm/inbox/conversations/${ID}`;
const ROUTES = [
  { method: 'GET', url: '/crm/inbox/conversations?tab=all' },
  { method: 'GET', url: '/crm/inbox/team' },
  { method: 'GET', url: ONE },
  { method: 'GET', url: `/threads/${encodeURIComponent(PHONE)}/conversation` },
  { method: 'GET', url: `${ONE}/notes` },
  { method: 'POST', url: `${ONE}/claim` },
  { method: 'POST', url: `${ONE}/assign`, body: { profile_id: null } },
  { method: 'POST', url: `${ONE}/status`, body: { action: 'close' } },
  { method: 'POST', url: `${ONE}/notes`, body: { body: 'x', mentions: [] } },
  { method: 'POST', url: `${ONE}/read` },
  { method: 'POST', url: `${ONE}/viewing` },
  { method: 'PUT', url: '/crm/inbox/availability', body: { available: false } },
] as const;

describe('the crm inbox routes with crm_inbox_enabled off', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t, false);
  });

  it.each(ROUTES)('$method $url answers 404 crm_section_off and touches nothing', async (r) => {
    const res = await t.call({ ...r });
    expect([res.statusCode, res.json().code]).toEqual([404, 'crm_section_off']);
    for (const repo of [t.inbox, t.state, t.marks, t.notes])
      for (const fn of Object.values(repo)) expect(fn).not.toHaveBeenCalled();
  });

  it('serves them once the section is on', async () => {
    inboxOn(t);
    const res = await t.call({ method: 'GET', url: '/crm/inbox/conversations?tab=all' });
    expect(res.statusCode).toBe(200);
  });
});

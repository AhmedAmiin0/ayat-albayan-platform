import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { crmInboxApp, ID, inboxOn, seesEverything, type CrmInboxApp } from './crm-inbox.fakes';

const ONE = `/crm/inbox/conversations/${ID}`;
const ROUTES = [
  { method: 'GET', url: ONE },
  { method: 'GET', url: `${ONE}/notes` },
  { method: 'POST', url: `${ONE}/claim` },
  { method: 'POST', url: `${ONE}/notes`, body: { body: 'x', mentions: [] } },
  { method: 'POST', url: `${ONE}/read` },
  { method: 'POST', url: `${ONE}/status`, body: { action: 'close' } },
  { method: 'POST', url: `${ONE}/viewing` },
] as const;

describe('/crm/inbox/conversations/:id with a chat the caller cannot see', () => {
  let t: CrmInboxApp;
  beforeAll(async () => {
    t = await crmInboxApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    seesEverything(t);
    inboxOn(t);
    t.inbox.seers.mockResolvedValue(new Set());
  });

  const nothingWritten = () => {
    for (const fn of [t.state.take, t.state.assign, t.state.setStatus, t.notes.add])
      expect(fn).not.toHaveBeenCalled();
    for (const fn of Object.values(t.marks)) expect(fn).not.toHaveBeenCalled();
    expect(t.notes.list).not.toHaveBeenCalled();
  };

  const OWN_KEY = ROUTES.filter((r) => !r.url.endsWith('/claim'));

  it.each(OWN_KEY)('$method $url is 404 for a teacher, nothing read or written', async (r) => {
    const res = await t.call({ ...r, token: 'teacher' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'conversation_not_found']);
    nothingWritten();
  });

  it('a teacher holds no inbox.claim: claiming any chat is 403 before it is looked up', async () => {
    const res = await t.call({ method: 'POST', url: `${ONE}/claim`, token: 'teacher' });
    expect([res.statusCode, res.json().code]).toEqual([403, 'forbidden']);
    expect(t.state.conversation).not.toHaveBeenCalled();
    nothingWritten();
  });

  it.each(ROUTES)('$method $url is 404 for an id that is no chat', async (r) => {
    t.state.conversation.mockResolvedValue(null);
    const res = await t.call({ ...r, token: 'sales' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'conversation_not_found']);
    nothingWritten();
  });
});

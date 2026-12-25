import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { broadcastsApp, switchOn, USERS, type BroadcastsApp } from './broadcasts.fakes';
import { B1, draftRecord, TAG } from './broadcasts.mocks';

const ONE = `/crm/broadcasts/${B1}`;

describe('who may use the campaigns (rule 15)', () => {
  let t: BroadcastsApp;
  beforeAll(async () => {
    t = await broadcastsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    t.keys.clear();
    switchOn(t, true);
  });

  it.each(['sales', 'teacher', 'assistant', 'guardian', 'student'] as const)(
    '%s gets nothing and nothing is read',
    async (token) => {
      const res = await t.call({ method: 'GET', url: '/crm/broadcasts', token });
      expect(res.statusCode).toBe(403);
      expect(t.broadcasts.page).not.toHaveBeenCalled();
    },
  );

  it('no login: 401, nothing read', async () => {
    const res = await t.app.inject({ method: 'GET', url: '/crm/broadcasts' });
    expect(res.statusCode).toBe(401);
    expect(t.broadcasts.page).not.toHaveBeenCalled();
  });

  it('an admin-based role without broadcast.send gets nothing', async () => {
    t.keys.set(USERS.custom.id, ['inbox.read']);
    const res = await t.call({ method: 'GET', url: '/crm/broadcasts', token: 'custom' });
    expect(res.statusCode).toBe(403);
  });

  it('with broadcast.send but no inbox.read: counts only, no people page', async () => {
    t.keys.set(USERS.custom.id, ['broadcast.send']);
    t.broadcasts.one.mockResolvedValue(draftRecord());
    t.reads.preview.mockResolvedValue({
      total: 2,
      left_out: {},
      counts_only: true,
      sample_name: null,
    });
    const preview = await t.call({ method: 'GET', url: `${ONE}/preview`, token: 'custom' });
    expect(preview.json()).toMatchObject({
      total: 2,
      counts_only: true,
      sample_name: null,
      body: null,
    });
    const people = await t.call({ method: 'GET', url: `${ONE}/people`, token: 'custom' });
    expect([people.statusCode, people.json().code]).toEqual([403, 'needs_inbox_read']);
    expect(t.reads.people).not.toHaveBeenCalled();
  });

  it('tagging needs contacts.edit', async () => {
    t.keys.set(USERS.custom.id, ['broadcast.send', 'inbox.read']);
    t.broadcasts.one.mockResolvedValue(draftRecord({ state: 'done' }));
    const res = await t.call({
      method: 'POST',
      url: `${ONE}/tag`,
      token: 'custom',
      body: { tag_id: TAG, who: 'sent' },
    });
    expect([res.statusCode, res.json().code]).toEqual([403, 'no_tag_right']);
    expect(t.reads.tag).not.toHaveBeenCalled();
  });

  it('an archived or unknown tag is 404 tag_not_found, nobody tagged', async () => {
    t.broadcasts.one.mockResolvedValue(draftRecord({ state: 'done' }));
    t.reads.liveTag.mockResolvedValue(false);
    const res = await t.call({
      method: 'POST',
      url: `${ONE}/tag`,
      body: { tag_id: TAG, who: 'sent' },
    });
    expect([res.statusCode, res.json().code]).toEqual([404, 'tag_not_found']);
    expect(t.reads.tag).not.toHaveBeenCalled();
  });

  it('an unknown campaign is 404 for an admin', async () => {
    const res = await t.call({ method: 'GET', url: ONE });
    expect([res.statusCode, res.json().code]).toEqual([404, 'broadcast_not_found']);
  });
});

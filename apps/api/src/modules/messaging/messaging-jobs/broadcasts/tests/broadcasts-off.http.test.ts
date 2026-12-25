import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { broadcastsApp, switchOn, type BroadcastsApp } from './broadcasts.fakes';
import { B1, TAG } from './broadcasts.mocks';

const ONE = `/crm/broadcasts/${B1}`;
const ROUTES = [
  { method: 'GET', url: '/crm/broadcasts' },
  { method: 'POST', url: '/crm/broadcasts', body: {} },
  { method: 'GET', url: '/crm/broadcasts/templates' },
  { method: 'GET', url: ONE },
  { method: 'PATCH', url: ONE, body: { version: 1, name: 'x' } },
  { method: 'GET', url: `${ONE}/preview` },
  { method: 'GET', url: `${ONE}/people` },
  { method: 'POST', url: `${ONE}/tag`, body: { tag_id: TAG, who: 'sent' } },
] as const;

describe('the campaigns routes with crm_broadcasts_enabled off', () => {
  let t: BroadcastsApp;
  beforeAll(async () => {
    t = await broadcastsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.resetAllMocks();
    switchOn(t, false);
  });

  it.each(ROUTES)('$method $url answers 404 crm_section_off and reads nothing', async (r) => {
    const res = await t.call({ ...r });
    expect([res.statusCode, res.json().code]).toEqual([404, 'crm_section_off']);
    for (const repo of [t.broadcasts, t.reads])
      for (const fn of Object.values(repo)) expect(fn).not.toHaveBeenCalled();
  });

  it('answers once the section is on', async () => {
    switchOn(t, true);
    expect((await t.call({ method: 'GET', url: '/crm/broadcasts' })).statusCode).toBe(200);
  });
});

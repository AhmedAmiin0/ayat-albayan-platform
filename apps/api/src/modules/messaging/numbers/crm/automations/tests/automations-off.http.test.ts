import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { automationsApp, switchOn, type AutomationsApp } from './automations.fakes';

const ID = 'a7000000-0000-4000-8000-000000000001';
const CONTACT = 'a7000000-0000-4000-8000-000000000002';
const ROUTES = [
  { method: 'GET', url: '/crm/automations' },
  { method: 'POST', url: '/crm/automations', body: { name: 'ترحيب' } },
  { method: 'GET', url: `/crm/automations/${ID}` },
  { method: 'PUT', url: `/crm/automations/${ID}/draft`, body: { version: 1, draft: {} } },
  { method: 'POST', url: `/crm/automations/${ID}/publish`, body: { version: 1 } },
  {
    method: 'POST',
    url: `/crm/automations/${ID}/state`,
    body: { from: 'off', to: 'on', version: 1 },
  },
  { method: 'POST', url: `/crm/automations/${ID}/test`, body: { contact_id: CONTACT } },
  { method: 'GET', url: `/crm/automations/${ID}/runs` },
  { method: 'GET', url: `/crm/automations/contacts/${CONTACT}` },
  { method: 'POST', url: `/crm/automations/contacts/${CONTACT}/stop` },
] as const;

describe('«الأتمتة» with crm_automations_enabled off', () => {
  let t: AutomationsApp;
  beforeAll(async () => {
    t = await automationsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    switchOn(t, false);
  });

  it.each(ROUTES)('$method $url answers 404 crm_section_off and reads nothing', async (r) => {
    const res = await t.call({ ...r });
    expect([res.statusCode, res.json().code]).toEqual([404, 'crm_section_off']);
    for (const repo of [t.automations, t.runs, t.contacts])
      for (const fn of Object.values(repo)) expect(fn).not.toHaveBeenCalled();
  });

  it('answers once the section is on', async () => {
    switchOn(t, true);
    expect((await t.call({ method: 'GET', url: '/crm/automations' })).statusCode).toBe(200);
  });
});

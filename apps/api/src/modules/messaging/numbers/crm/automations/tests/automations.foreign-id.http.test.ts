import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { automationsApp, switchOn, USERS, type AutomationsApp } from './automations.fakes';

// A contact id the caller may not see answers 404 and changes nothing (owned-routes.json).
const FOREIGN = 'f0000000-0000-4000-8000-000000000001';

describe('a contact the caller cannot see', () => {
  let t: AutomationsApp;
  beforeAll(async () => {
    t = await automationsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    switchOn(t, true);
    t.contacts.visible.mockResolvedValue([]);
  });

  it.each([
    { method: 'GET', url: `/crm/automations/contacts/${FOREIGN}` },
    { method: 'POST', url: `/crm/automations/contacts/${FOREIGN}/stop` },
  ] as const)('$method $url is 404 and reads no run', async (route) => {
    const res = await t.call({ ...route, token: 'sales' });
    expect([res.statusCode, res.json().code]).toEqual([404, 'contact_not_found']);
    expect(t.contacts.visible).toHaveBeenCalledWith(USERS.sales.id, [FOREIGN]);
    expect(t.runs.openCount).not.toHaveBeenCalled();
    expect(t.runs.stopForContact).not.toHaveBeenCalled();
  });
});

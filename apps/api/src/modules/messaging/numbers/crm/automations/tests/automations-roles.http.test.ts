import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { automationsApp, switchOn, USERS, type AutomationsApp } from './automations.fakes';

const CONTACT = 'a7000000-0000-4000-8000-000000000002';
const LIST = { method: 'GET', url: '/crm/automations' } as const;
const STOP = { method: 'POST', url: `/crm/automations/contacts/${CONTACT}/stop` } as const;

describe('who may use «الأتمتة» (docs/77-crm-automations-plan rule 15)', () => {
  let t: AutomationsApp;
  beforeAll(async () => {
    t = await automationsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    t.keys.clear();
    switchOn(t, true);
  });

  it('the admin manages automations', async () => {
    expect((await t.call({ ...LIST, token: 'admin' })).statusCode).toBe(200);
  });

  it.each(['sales', 'teacher', 'assistant', 'guardian', 'student'] as const)(
    '%s may not, and nothing is read',
    async (token) => {
      expect((await t.call({ ...LIST, token })).statusCode).toBe(403);
      expect(t.automations.list).not.toHaveBeenCalled();
    },
  );

  it('nobody signed in gets 401', async () => {
    expect((await t.call({ ...LIST, token: 'nobody' })).statusCode).toBe(401);
  });

  it('a custom role granted automation.manage manages them; a teacher never, whatever its keys', async () => {
    t.keys.set(USERS.sales.id, ['automation.manage']);
    expect((await t.call({ ...LIST, token: 'sales' })).statusCode).toBe(200);
    t.keys.set(USERS.teacher.id, ['automation.manage']);
    expect((await t.call({ ...LIST, token: 'teacher' })).statusCode).toBe(403);
  });

  it('the run log shows names only with inbox.read', async () => {
    const id = 'a7000000-0000-4000-8000-000000000001';
    t.keys.set(USERS.sales.id, ['automation.manage']);
    await t.call({ method: 'GET', url: `/crm/automations/${id}/runs`, token: 'sales' });
    expect(t.runs.names).not.toHaveBeenCalled();
    await t.call({ method: 'GET', url: `/crm/automations/${id}/runs`, token: 'admin' });
    expect(t.runs.names).toHaveBeenCalled();
  });

  it('the chat stop needs inbox.send and a contact the caller sees; never a teacher', async () => {
    expect((await t.call({ ...STOP, token: 'sales' })).json()).toEqual({ ended: 1 });
    expect(t.runs.stopForContact).toHaveBeenCalledWith(CONTACT, USERS.sales.id);
    expect((await t.call({ ...STOP, token: 'teacher' })).statusCode).toBe(403);
    t.keys.set(USERS.sales.id, ['inbox.read']);
    expect((await t.call({ ...STOP, token: 'sales' })).statusCode).toBe(403);
    t.keys.clear();
    t.contacts.visible.mockResolvedValueOnce([]);
    expect((await t.call({ ...STOP, token: 'sales' })).statusCode).toBe(404);
    expect(t.runs.stopForContact).toHaveBeenCalledTimes(1);
  });
});

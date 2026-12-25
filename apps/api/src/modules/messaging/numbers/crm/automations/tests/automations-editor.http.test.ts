import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { record } from './automation-record';
import { automationsApp, switchOn, type AutomationsApp } from './automations.fakes';

const ID = 'a7000000-0000-4000-8000-000000000001';
const text = { kind: 'send' as const, key: 's', message: { kind: 'text' as const, text: 'أهلًا' } };

describe('the editor’s refusals', () => {
  let t: AutomationsApp;
  beforeAll(async () => {
    t = await automationsApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    switchOn(t, true);
  });

  it('refuses to publish a text on a tag start with 422 and the step, and writes nothing', async () => {
    t.automations.read.mockResolvedValue(record([text]));
    const res = await t.call({
      method: 'POST',
      url: `/crm/automations/${ID}/publish`,
      body: { version: 1 },
    });
    expect(res.statusCode).toBe(422);
    expect(res.json().problems).toEqual([
      { problem: 'text_outside_window', step_key: 's', step_kind: 'send' },
    ]);
    expect(t.automations.publish).not.toHaveBeenCalled();
  });

  it('publishes a clean draft', async () => {
    t.automations.read.mockResolvedValue(record());
    const res = await t.call({
      method: 'POST',
      url: `/crm/automations/${ID}/publish`,
      body: { version: 1 },
    });
    expect(res.statusCode).toBe(201);
    expect(t.automations.publish).toHaveBeenCalledWith(
      expect.objectContaining({ id: ID, version: 1 }),
    );
  });

  it.each(['stale', 'state_changed', 'no_version'] as const)('answers 409 %s', async (result) => {
    t.automations.read.mockResolvedValue(record());
    t.automations.setState.mockResolvedValueOnce(result);
    const body = { from: 'off', to: 'on', version: 1 };
    const res = await t.call({ method: 'POST', url: `/crm/automations/${ID}/state`, body });
    expect([res.statusCode, res.json().code]).toEqual([409, result]);
  });

  it('a test goes only to a team phone: 409 not_team', async () => {
    t.automations.test.mockResolvedValueOnce({ result: 'not_team' });
    const body = { contact_id: 'a7000000-0000-4000-8000-000000000002' };
    const res = await t.call({ method: 'POST', url: `/crm/automations/${ID}/test`, body });
    expect([res.statusCode, res.json().code]).toEqual([409, 'not_team']);
  });

  it('an unknown automation is 404', async () => {
    t.automations.read.mockResolvedValueOnce(null);
    const res = await t.call({ method: 'GET', url: `/crm/automations/${ID}` });
    expect([res.statusCode, res.json().code]).toEqual([404, 'automation_not_found']);
  });

  it('refuses extra keys and a tree of 21 steps before any write', async () => {
    const steps = Array.from({ length: 21 }, (_, i) => ({ kind: 'end', key: `e${i}` }));
    const draft = {
      name: 'x',
      trigger: null,
      steps,
      once: true,
      include_families: false,
      sender_key: null,
    };
    const res = await t.call({
      method: 'PUT',
      url: `/crm/automations/${ID}/draft`,
      body: { version: 1, draft },
    });
    expect(res.statusCode).toBe(400);
    const extra = await t.call({
      method: 'POST',
      url: `/crm/automations/${ID}/publish`,
      body: { version: 1, x: 1 },
    });
    expect(extra.statusCode).toBe(400);
    expect(t.automations.save).not.toHaveBeenCalled();
  });
});

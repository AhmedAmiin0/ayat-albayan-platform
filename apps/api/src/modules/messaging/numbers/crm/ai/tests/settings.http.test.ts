import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { answersApp, answersOn, type AnswersApp, USERS } from './crm-answers.fakes';

const URL = '/crm/answers/settings';
const SAVE = {
  mode: 'draft',
  max_per_chat: 2,
  when: 'always',
  families: false,
  provider: 'claude',
  tone: 'ردود قصيرة بالعربية الفصحى',
  model: '',
};

describe('GET / PUT /crm/answers/settings', () => {
  let t: AnswersApp;
  beforeAll(async () => {
    t = await answersApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    answersOn(t);
  });

  it('reads the values and only whether the key is saved, never the key', async () => {
    const res = await t.call({ method: 'GET', url: URL });
    expect(res.json()).toEqual({
      mode: 'draft',
      max_per_chat: 3,
      when: 'outside_hours',
      families: false,
      provider: 'claude',
      tone: '',
      model: '',
      key: 'saved',
    });
    expect(res.body).not.toContain('invented-key');
    t.key.state.mockReturnValueOnce('missing');
    expect((await t.call({ method: 'GET', url: URL })).json()).toMatchObject({ key: 'missing' });
  });

  it('saves the values through the settings store, audited without the tone text', async () => {
    const res = await t.call({ method: 'PUT', url: URL, body: SAVE });
    expect(res.statusCode).toBe(200);
    expect(t.settings.write).toHaveBeenCalledWith(
      expect.objectContaining({ crm_answers_mode: 'draft', crm_answers_max_per_chat: 2 }),
      USERS.admin.id,
    );
    expect(t.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'answers_settings' }),
    );
    expect(JSON.stringify(t.audit.record.mock.calls)).not.toContain('ردود قصيرة');
  });

  it('mode auto is refused with its own code, nothing written', async () => {
    const res = await t.call({ method: 'PUT', url: URL, body: { ...SAVE, mode: 'auto' } });
    expect([res.statusCode, res.json().code]).toEqual([409, 'answers_auto_not_ready']);
    expect(t.settings.write).not.toHaveBeenCalled();
  });

  it.each(['sales', 'teacher'] as const)('%s lacks ai.manage: 403', async (token) => {
    expect((await t.call({ method: 'GET', url: URL, token })).statusCode).toBe(403);
    expect((await t.call({ method: 'PUT', url: URL, token, body: SAVE })).statusCode).toBe(403);
  });

  it('section off: 404 for the admin too', async () => {
    answersOn(t, { crm_ai_enabled: false });
    expect((await t.call({ method: 'GET', url: URL })).statusCode).toBe(404);
  });
});

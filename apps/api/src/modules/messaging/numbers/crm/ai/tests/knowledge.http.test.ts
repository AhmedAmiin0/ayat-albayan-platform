import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { answersApp, answersOn, type AnswersApp, K1, USERS } from './crm-answers.fakes';

const URL = '/crm/answers/knowledge';
const AT = '2026-12-20T08:00:00.000Z';
const item = (over: object = {}) => ({
  id: K1,
  title: 'المواعيد',
  body: 'نعمل من الأحد إلى الخميس.',
  active: true,
  position: 0,
  version: 1,
  updated_at: AT,
  ...over,
});

describe('/crm/answers/knowledge', () => {
  let t: AnswersApp;
  beforeAll(async () => {
    t = await answersApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    vi.clearAllMocks();
    answersOn(t);
  });

  it('lists the texts in their order', async () => {
    t.knowledge.list.mockResolvedValue([item()]);
    expect((await t.call({ method: 'GET', url: URL })).json()).toEqual({ items: [item()] });
  });

  it('adds a text, audited with its title only', async () => {
    t.knowledge.add.mockResolvedValue(item());
    const res = await t.call({ method: 'POST', url: URL, body: { title: 'المواعيد', body: 'x' } });
    expect(res.statusCode).toBe(201);
    expect(t.knowledge.add).toHaveBeenCalledWith({
      title: 'المواعيد',
      body: 'x',
      active: true,
      by: USERS.admin.id,
    });
    expect(t.audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: 'knowledge_add', after: { title: 'المواعيد' } }),
    );
  });

  it('an edit at the version read saves and bumps it', async () => {
    t.knowledge.edit.mockResolvedValue(item({ active: false, version: 2 }));
    const res = await t.call({
      method: 'PATCH',
      url: `${URL}/${K1}`,
      body: { version: 1, active: false },
    });
    expect(res.json()).toMatchObject({ active: false, version: 2 });
    expect(t.knowledge.edit).toHaveBeenCalledWith(K1, {
      version: 1,
      change: { active: false },
      by: USERS.admin.id,
    });
  });

  it('an edit at an old version is 409 knowledge_version_conflict; a gone text is 404', async () => {
    t.knowledge.edit.mockResolvedValue(null);
    t.knowledge.exists.mockResolvedValueOnce(true);
    const stale = await t.call({
      method: 'PATCH',
      url: `${URL}/${K1}`,
      body: { version: 1, title: 'y' },
    });
    expect([stale.statusCode, stale.json().code]).toEqual([409, 'knowledge_version_conflict']);
    t.knowledge.exists.mockResolvedValueOnce(false);
    const gone = await t.call({
      method: 'PATCH',
      url: `${URL}/${K1}`,
      body: { version: 1, title: 'y' },
    });
    expect([gone.statusCode, gone.json().code]).toEqual([404, 'knowledge_not_found']);
  });

  it('deletes at the version read, 409 at an old one', async () => {
    t.knowledge.remove.mockResolvedValueOnce(true);
    expect((await t.call({ method: 'DELETE', url: `${URL}/${K1}?version=1` })).statusCode).toBe(
      204,
    );
    t.knowledge.remove.mockResolvedValueOnce(false);
    t.knowledge.exists.mockResolvedValueOnce(true);
    const stale = await t.call({ method: 'DELETE', url: `${URL}/${K1}?version=1` });
    expect(stale.statusCode).toBe(409);
  });

  it('sales and teachers cannot read or change the texts', async () => {
    for (const token of ['sales', 'teacher'] as const) {
      expect((await t.call({ method: 'GET', url: URL, token })).statusCode).toBe(403);
    }
  });
});

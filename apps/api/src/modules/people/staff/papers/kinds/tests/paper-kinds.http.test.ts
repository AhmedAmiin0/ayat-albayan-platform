import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { conflict } from '@/common/http/errors';
import { papersApp, type PapersApp } from '@/modules/people/staff/papers/tests/staff-papers.fakes';
import { ID, identity } from '@/modules/people/staff/papers/tests/staff-papers.rows';

const { id: _, key: _key, position: _at, active: _on, ...KIND } = identity;
const URL = '/hr/paper-kinds';

let t: PapersApp;
beforeAll(async () => {
  t = await papersApp();
});
afterAll(() => t.app.close());
beforeEach(() => t.reset());

describe('the kinds of paper', () => {
  it.each(['staff.read', 'staff.papers', 'settings.read'] as const)(
    'are read with %s, the switched-off ones too',
    async (key) => {
      t.holds(key);
      const off = { ...identity, active: false };
      t.kinds.all.mockResolvedValue([off]);
      const answer = await t.call({ method: 'GET', url: URL, token: 'person' });
      expect(answer).toMatchObject({ status: 200, body: { items: [off] } });
      const change = { method: 'PATCH', url: `${URL}/${identity.id}`, token: 'person' } as const;
      expect((await t.call({ ...change, body: { active: true } })).status).toBe(403);
    },
  );

  it('are added with each reminder day once, the longest first', async () => {
    const body = { ...KIND, remind_days: [7, 30, 7] };
    expect(await t.call({ method: 'POST', url: URL, body })).toMatchObject({ status: 201 });
    const stored = { ...KIND, remind_days: [30, 7] };
    expect(t.kinds.insert).toHaveBeenCalledExactlyOnceWith(stored, ID.admin);
  });

  it('are changed field by field and switched off, never deleted', async () => {
    t.kinds.update.mockResolvedValue({ ...identity, active: false });
    const route = { method: 'PATCH', url: `${URL}/${identity.id}` } as const;
    const answer = await t.call({ ...route, body: { active: false } });
    expect(answer).toMatchObject({ status: 200, body: { active: false } });
    expect(t.kinds.update).toHaveBeenCalledExactlyOnceWith(identity.id, { active: false });
    expect((await t.call({ method: 'DELETE', url: route.url })).status).toBe(404);
  });

  it('answer an unknown kind 404 and a taken name 409', async () => {
    const route = {
      method: 'PATCH',
      url: `${URL}/${ID.nobody}`,
      body: { name_ar: 'الهوية' },
    } as const;
    const gone = { status: 404, body: { code: 'paper_kind_not_found' } };
    expect(await t.call(route)).toMatchObject(gone);
    t.kinds.update.mockRejectedValue(conflict('paper_kind_name_taken'));
    expect(await t.call(route)).toMatchObject({
      status: 409,
      body: { code: 'paper_kind_name_taken' },
    });
  });
});

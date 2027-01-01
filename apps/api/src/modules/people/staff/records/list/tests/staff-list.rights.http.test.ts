import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { staffApp, type StaffApp } from '@/modules/people/staff/records/tests/staff-records.fakes';
import { ID, pageRow, person } from '@/modules/people/staff/records/tests/staff-records.rows';

// What each right shows of the list (docs/83-hr.md §4): a field without its key is absent.

const LEADER = person({ id: ID.leader, profile_id: ID.login });

describe('GET /hr/staff by right', () => {
  let t: StaffApp;
  beforeAll(async () => {
    t = await staffApp();
  });
  afterAll(() => t.app.close());
  beforeEach(() => {
    t.reset();
    const contract = { contract_kind: 'open' as const, paid_by: null };
    t.people.page.mockResolvedValue([pageRow({ ...contract, away_today: true })]);
    t.people.counts.mockResolvedValue({ working: 3, away_today: 1 });
  });

  const list = (query = '') => t.call({ method: 'GET', url: `/hr/staff${query}`, token: 'person' });
  const cut = ({ body }: Awaited<ReturnType<typeof list>>) => ({
    row: ['contract', 'papers', 'away_today'].filter((key) => key in body.items[0]),
    counts: Object.keys(body.counts),
  });

  it('staff.read alone shows the contract and nothing of papers or leave', async () => {
    t.holds('staff.read');
    expect(cut(await list())).toEqual({ row: ['contract'], counts: ['working'] });
    expect(t.people.facts).not.toHaveBeenCalled();
  });

  it('staff.papers alone shows the papers and no contract', async () => {
    t.holds('staff.papers');
    expect(cut(await list())).toEqual({
      row: ['papers'],
      counts: ['working', 'papers_ending', 'papers_waiting'],
    });
  });

  it('staff.leave adds the day off', async () => {
    t.holds('staff.read', 'staff.leave');
    const shown = { row: ['contract', 'away_today'], counts: ['working', 'away_today'] };
    expect(cut(await list())).toEqual(shown);
  });

  it('a leader gets the own people only, cut in the query, and none of those fields', async () => {
    t.holds();
    t.people.ofLogin.mockResolvedValue(LEADER);
    expect(cut(await list())).toEqual({ row: [], counts: ['working'] });
    expect(t.people.ofLogin).toHaveBeenCalledWith(ID.login);
    expect(t.people.page.mock.calls[0]?.[0]).toMatchObject({ leader: ID.leader });
    expect(t.people.counts.mock.calls[0]?.[0]).toBe(ID.leader);
  });

  it('anyone else is told there is no such page', async () => {
    t.holds('students.read');
    expect(await list()).toMatchObject({ status: 404, body: { code: 'staff_not_found' } });
    expect(t.people.page).not.toHaveBeenCalled();
    expect(t.people.counts).not.toHaveBeenCalled();
  });

  it.each([
    ['?papers=missing', 'staff.papers'],
    ['?state=away', 'staff.leave'],
  ])('%s without its key is 403 and reads nothing', async (query, permission) => {
    t.holds('staff.read');
    const refused = { code: 'permission_not_held', permission };
    expect(await list(query)).toMatchObject({ status: 403, body: refused });
    expect(t.people.page).not.toHaveBeenCalled();
  });
});

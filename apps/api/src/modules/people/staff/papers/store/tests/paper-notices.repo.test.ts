import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PaperNoticesRepo } from '@/modules/people/staff/papers/store/paper-notices.repo';
import { StaffOpensRepo } from '@/modules/people/staff/papers/store/staff-opens.repo';
import { ID, identity } from '@/modules/people/staff/papers/tests/staff-papers.rows';

const ENDING = {
  profile_id: ID.login,
  owner: { ended_on: null },
  papers: [
    {
      ...{ id: ID.paper, kind_id: identity.id, contract_id: null },
      ...{ valid_until: '2027-02-20', accepted_at: '2026-12-01T08:00:00.123456+00:00' },
    },
  ],
  contracts: [{ id: ID.contract, from_day: '2026-01-04', until_day: '2027-01-31' }],
};

describe('PaperNoticesRepo', () => {
  it('reads what ends between two days in one call', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:staff_papers_ending': [{ data: [ENDING] }] });
    const days = { from: '2026-12-15', until: '2027-12-22' };
    expect(await new PaperNoticesRepo(db).ending(days)).toEqual([ENDING]);
    expect(argsOf('rpc:staff_papers_ending', 'rpc')).toEqual([
      { p_from: '2026-12-15', p_until: '2027-12-22' },
    ]);
  });

  it('reads who holds staff.papers', async () => {
    const { db, argsOf } = fakeDb({ 'rpc:profiles_holding': [{ data: [ID.admin] }] });
    expect(await new PaperNoticesRepo(db).holders()).toEqual([ID.admin]);
    expect(argsOf('rpc:profiles_holding', 'rpc')).toEqual([{ p_key: 'staff.papers' }]);
  });

  it('says which notices were given, a short address a read', async () => {
    const keys = Array.from({ length: 90 }, (_, i) => `meeting_invite:staff_paper_ends:${i}`);
    const answers = [{ data: [{ dedup_key: keys[0] }] }, { data: [{ dedup_key: keys[80] }] }];
    const { db, calls } = fakeDb({ push_notifications: answers });
    const told = await new PaperNoticesRepo(db).told(keys);
    expect([...told]).toEqual([keys[0], keys[80]]);
    const asked = calls.filter((c) => c.method === 'in').map((c) => c.args[1]);
    expect(asked.flat()).toEqual(keys);
    for (const chunk of asked) expect((chunk as string[]).length).toBeLessThanOrEqual(50);
  });
});

describe('StaffOpensRepo', () => {
  const line = { memberId: ID.member, paperId: ID.paper, openedBy: ID.admin };

  it('writes who opened which paper', async () => {
    const { db, argsOf } = fakeDb({ staff_opens: [{}] });
    await new StaffOpensRepo(db).write(line);
    expect(argsOf('staff_opens', 'insert')).toEqual([
      { member_id: ID.member, what: 'paper', subject_id: ID.paper, opened_by: ID.admin },
    ]);
  });

  it('throws when the line is not written', async () => {
    const { db } = fakeDb({ staff_opens: [{ error: { message: 'down' } }] });
    await expect(new StaffOpensRepo(db).write(line)).rejects.toThrow();
  });
});

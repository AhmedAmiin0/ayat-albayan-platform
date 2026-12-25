import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { ownStaff, refusal } from '../../support/people/hr';
import { acceptPaper, addPaper, kindOf, paper, stored } from '../../support/people/hr-papers';

// staff_paper_add and staff_paper_accept (docs/81-hr.md §6), as the API calls them. Rolled back.

const REPLACES = 'paper_replaces';
const DAY = '2027-06-30';

interface Setup {
  member: string;
  kind: string;
  actor: string;
}

const setup = async (tx: Tx): Promise<Setup> => ({
  member: await ownStaff(tx, 'سلمى تجربة'),
  kind: await kindOf(tx, 'identity'),
  actor: await userId(tx, USERS.admin.email),
});

const toldOf = async (tx: Tx, member: string): Promise<string[]> => {
  const rows = await tx<{ paper: string }[]>`select payload ->> 'paper_id' as paper
    from public.domain_events
    where kind = 'staff_paper.changed' and payload ->> 'member_id' = ${member}`;
  return rows.map((row) => row.paper);
};

test.describe('the writes of a staff paper', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('a paper of the office is accepted at once and takes the place of the old one', async () => {
    await rolledBack(async (tx) => {
      const to = await setup(tx);
      const old = await paper(tx, to);
      const id = await addPaper(tx, { ...to, replaces: old });
      expect(await stored(tx, id)).toEqual({ accepted: true, until: null, replaced_by: null });
      expect((await stored(tx, old))?.replaced_by).toBe(id);
      expect((await toldOf(tx, to.member)).toSorted()).toEqual([old, id].toSorted());
    });
  });

  test('a paper that may not be replaced refuses the whole write', async () => {
    await rolledBack(async (tx) => {
      const to = await setup(tx);
      const old = await paper(tx, to);
      const by = await addPaper(tx, { ...to, replaces: old });
      const other = await ownStaff(tx, 'هدى تجربة');
      const refused = {
        'already replaced': old,
        waiting: await paper(tx, { ...to, waiting: true }),
        'of another person': await paper(tx, { ...to, member: other }),
        'of another kind': await paper(tx, { ...to, kind: await kindOf(tx, 'residence') }),
        'not there': crypto.randomUUID(),
      };
      const before = await tx`select id from public.staff_papers where member_id = ${to.member}`;
      for (const [why, replaces] of Object.entries(refused))
        expect(await refusal(tx, () => addPaper(tx, { ...to, replaces })), why).toBe(REPLACES);
      await tx`update public.staff_papers set deleted_at = now() where id = ${by}`;
      expect(await refusal(tx, () => addPaper(tx, { ...to, replaces: by }))).toBe(REPLACES);
      const after = await tx`select id from public.staff_papers where member_id = ${to.member}`;
      expect(after.count).toBe(before.count);
    });
  });

  test('a paper the person sent is accepted once, with their day or the office’s', async () => {
    await rolledBack(async (tx) => {
      const { actor, ...to } = await setup(tx);
      const sent = () => paper(tx, { ...to, until: DAY, waiting: true });
      const accept = (id: string, day?: string | null) =>
        acceptPaper(tx, { member: to.member, id, actor, day });
      const [kept, changed, without] = [await sent(), await sent(), await sent()];
      expect(await accept(kept)).toBe(true);
      expect(await accept(kept, '2028-01-01')).toBe(false);
      expect(await accept(changed, '2028-01-01')).toBe(true);
      expect(await accept(without, null)).toBe(true);
      const days = [await stored(tx, kept), await stored(tx, changed), await stored(tx, without)];
      expect(days.map((row) => row?.until)).toEqual([DAY, '2028-01-01', null]);
      expect(days.map((row) => row?.accepted)).toEqual([true, true, true]);
    });
  });

  test('nobody accepts a paper through another person, nor a deleted one', async () => {
    await rolledBack(async (tx) => {
      const { actor, ...to } = await setup(tx);
      const id = await paper(tx, { ...to, waiting: true });
      const other = await ownStaff(tx, 'هدى تجربة');
      expect(await acceptPaper(tx, { member: other, id, actor })).toBe(false);
      await tx`update public.staff_papers set deleted_at = now() where id = ${id}`;
      expect(await acceptPaper(tx, { member: to.member, id, actor })).toBe(false);
      expect((await stored(tx, id))?.accepted).toBe(false);
    });
  });

  test('an acceptance that cannot replace leaves the paper waiting', async () => {
    await rolledBack(async (tx) => {
      const { actor, ...to } = await setup(tx);
      const id = await paper(tx, { ...to, waiting: true });
      const replaces = await paper(tx, { ...to, kind: await kindOf(tx, 'residence') });
      const accept = () => acceptPaper(tx, { member: to.member, id, actor, replaces });
      expect(await refusal(tx, accept)).toBe(REPLACES);
      expect((await stored(tx, id))?.accepted).toBe(false);
    });
  });
});

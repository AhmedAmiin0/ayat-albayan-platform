import { expect, test } from '@playwright/test';
import { rolledBack, userId, type Tx } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { ownStaff } from '../../support/people/hr';
import {
  acceptPaper,
  addPaper,
  claimPaper,
  hidePaper,
  kindOf,
  paper,
  stored,
} from '../../support/people/hr-papers';
import { asApi } from '../../support/people/hr-records';

// staff_paper_claim and staff_paper_hide (docs/81-hr.md §6): deleting a paper as the API does it,
// around the removal of its file. Rolled back.

const SOON = '2027-03-10';

const setup = async (tx: Tx) => ({
  member: await ownStaff(tx, 'سلمى تجربة'),
  kind: await kindOf(tx, 'identity'),
  actor: await userId(tx, USERS.admin.email),
});

/** Whether a paper is among those the reminders are worked out from. */
const isReminded = async (tx: Tx, id: string): Promise<boolean> => {
  const [row] = await asApi(
    tx,
    () => tx<{ all: string }[]>`
      select public.staff_papers_ending('2027-01-01', '2027-03-31')::text as all`,
  );
  return row?.all.includes(id) ?? false;
};

const placeOf = async (tx: Tx, id: string) => (await stored(tx, id))?.replaced_by;

test.describe('deleting a staff paper', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('gives the place back to the paper before it, which is reminded of again', async () => {
    await rolledBack(async (tx) => {
      const { member, ...to } = await setup(tx);
      const old = await paper(tx, { ...to, member, until: SOON });
      const by = await addPaper(tx, { ...to, member, replaces: old });
      expect(await isReminded(tx, old)).toBe(false);
      await hidePaper(tx, { member, id: by });
      expect(await placeOf(tx, old)).toBeNull();
      expect(await isReminded(tx, old)).toBe(true);
    });
  });

  test('from the middle of a chain leaves the first one replaced by the last', async () => {
    await rolledBack(async (tx) => {
      const { member, ...to } = await setup(tx);
      const first = await paper(tx, { ...to, member });
      const middle = await addPaper(tx, { ...to, member, replaces: first });
      const last = await addPaper(tx, { ...to, member, replaces: middle });
      await hidePaper(tx, { member, id: middle });
      expect(await placeOf(tx, first)).toBe(last);
      await hidePaper(tx, { member, id: last });
      expect(await placeOf(tx, first)).toBeNull();
      expect(await claimPaper(tx, { member, id: middle, waiting: false })).toBe(false);
    });
  });

  test('a second time, or through another person, changes nothing', async () => {
    await rolledBack(async (tx) => {
      const { member, ...to } = await setup(tx);
      const other = await ownStaff(tx, 'هدى تجربة');
      const old = await paper(tx, { ...to, member });
      const by = await addPaper(tx, { ...to, member, replaces: old });
      expect(await claimPaper(tx, { member: other, id: by, waiting: false })).toBe(false);
      await hidePaper(tx, { member: other, id: by });
      expect(await placeOf(tx, old)).toBe(by);
      await hidePaper(tx, { member, id: by });
      const next = await addPaper(tx, { ...to, member, replaces: old });
      await hidePaper(tx, { member, id: by });
      expect(await placeOf(tx, old)).toBe(next);
    });
  });

  test('claims a waiting paper only while it waits, and nobody accepts it then', async () => {
    await rolledBack(async (tx) => {
      const { member, actor, kind } = await setup(tx);
      const id = await paper(tx, { member, kind, waiting: true });
      expect(await claimPaper(tx, { member, id, waiting: true })).toBe(true);
      expect(await acceptPaper(tx, { member, id, actor })).toBe(false);
      const accepted = await paper(tx, { member, kind, waiting: true });
      expect(await acceptPaper(tx, { member, id: accepted, actor })).toBe(true);
      expect(await claimPaper(tx, { member, id: accepted, waiting: true })).toBe(false);
      expect(await claimPaper(tx, { member, id: accepted, waiting: false })).toBe(true);
    });
  });

  test('that failed on the way lets the paper be accepted again after five minutes', async () => {
    await rolledBack(async (tx) => {
      const { member, actor, kind } = await setup(tx);
      const id = await paper(tx, { member, kind, waiting: true });
      const claimedAgo = (minutes: number) => tx`update public.staff_papers
        set removing_at = now() - make_interval(mins => ${minutes}) where id = ${id}`;
      await claimedAgo(4);
      expect(await acceptPaper(tx, { member, id, actor })).toBe(false);
      await claimedAgo(6);
      expect(await acceptPaper(tx, { member, id, actor })).toBe(true);
    });
  });
});

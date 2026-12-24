import { expect, test } from '@playwright/test';
import { rolledBack } from '../../support/core/rls';
import { staffUser } from '../../support/messaging/crm';
import { ownStaff, refusal } from '../../support/people/hr';
import { kindOf, openContract, paper, replaces } from '../../support/people/hr-papers';

// What the papers of the staff file must agree on (docs/81-hr.md §6). Rolled back.

const CONTRACT = 'paper_contract';
const REPLACES = 'paper_replaces';

test.describe('staff papers', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  test('only the paper of a contract names one, of the same person and without a day', async () => {
    await rolledBack(async (tx) => {
      const [member, other] = [await ownStaff(tx, 'سلمى تجربة'), await ownStaff(tx, 'هدى تجربة')];
      const [mine, theirs] = [await openContract(tx, member), await openContract(tx, other)];
      const [kind, identity] = [await kindOf(tx, 'contract'), await kindOf(tx, 'identity')];
      const until = '2027-12-31';
      const add = (extra: { kind: string; contract?: string; until?: string }) =>
        refusal(tx, () => paper(tx, { member, ...extra }));
      expect(await add({ kind })).toBe(CONTRACT);
      expect(await add({ kind, contract: theirs })).toBe(CONTRACT);
      expect(await add({ kind, contract: mine, until })).toBe(CONTRACT);
      expect(await add({ kind, contract: mine })).toBe('ok');
      expect(await add({ kind: identity, contract: mine })).toBe(CONTRACT);
      expect(await add({ kind: identity, until })).toBe('ok');
    });
  });

  test('a waiting paper takes no place until it is accepted', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'سلمى تجربة');
      const kind = await kindOf(tx, 'identity');
      const old = await paper(tx, { member, kind });
      const by = await paper(tx, { member, kind, waiting: true });
      expect(await refusal(tx, () => replaces(tx, { old, by }))).toBe(REPLACES);
      await tx`update public.staff_papers set accepted_at = now() where id = ${by}`;
      expect(await refusal(tx, () => replaces(tx, { old, by }))).toBe('ok');
      const takeBack = () => tx`update public.staff_papers set accepted_at = null where id = ${by}`;
      expect(await refusal(tx, takeBack)).toBe(REPLACES);
    });
  });

  test('a paper replaces one of the same person and kind only', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'سلمى تجربة');
      const kind = await kindOf(tx, 'identity');
      const old = await paper(tx, { member, kind });
      const foreign = await paper(tx, { member: await ownStaff(tx, 'هدى تجربة'), kind });
      const otherKind = await paper(tx, { member, kind: await kindOf(tx, 'residence') });
      const swap = (by: string) => refusal(tx, () => replaces(tx, { old, by }));
      expect(await swap(foreign)).toBe(REPLACES);
      expect(await swap(otherKind)).toBe(REPLACES);
      expect(await swap(old)).toBe('staff_papers_replaced_check');
    });
  });

  test('a stored file belongs to one row', async () => {
    await rolledBack(async (tx) => {
      const member = await ownStaff(tx, 'سلمى تجربة');
      const file = { member, kind: await kindOf(tx, 'identity'), path: 'e2e/same.pdf' };
      await paper(tx, file);
      expect(await refusal(tx, () => paper(tx, file))).toBe('staff_papers_path_key');
    });
  });

  test('an opening outlives the login that made it, without its name', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-opener', role: 'sales' });
      const member = await ownStaff(tx, 'سلمى تجربة');
      await tx`insert into public.staff_opens (member_id, what, opened_by)
        values (${member}, 'account', ${login})`;
      await tx`delete from auth.users where id = ${login}`;
      const rows = await tx`select what, opened_by from public.staff_opens
        where member_id = ${member}`;
      expect([...rows]).toEqual([{ what: 'account', opened_by: null }]);
    });
  });
});

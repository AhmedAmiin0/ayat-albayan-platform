import { expect, test } from '@playwright/test';
import { as, rolledBack, userId } from '../../support/core/rls';
import { USERS } from '../../support/core/users';
import { staffUser } from '../../support/messaging/crm';
import { ownStaff, refusal, staff, STAFF_TABLES } from '../../support/people/hr';
import { code } from '../../support/people/test-accounts';

// Who reaches the staff tables (docs/81-hr.md §4): the API's service role and nobody else, and
// an opening, once written, stays. Rolled back.

const DENIED = '42501';

test.describe('staff access', () => {
  test.beforeEach(() =>
    test.skip(test.info().project.name !== 'desktop', 'database only: one run'),
  );

  for (const table of STAFF_TABLES)
    test(`no client reads or writes ${table}, not even an admin`, async () => {
      await rolledBack(async (tx) => {
        const admin = await userId(tx, USERS.admin.email);
        const read = () => tx`select 1 from public.${tx(table)} limit 1`;
        expect(await code(tx, () => as(tx, admin, read))).toBe(DENIED);
        const remove = () => tx`delete from public.${tx(table)}`;
        expect(await code(tx, () => as(tx, admin, remove))).toBe(DENIED);
        const anon = async () => {
          await tx`set local role anon`;
          await read();
        };
        expect(await code(tx, anon)).toBe(DENIED);
        const [open] = await tx<{ policies: number; rls: boolean }[]>`select
            c.relrowsecurity as rls,
            (select count(*)::int from pg_policy p where p.polrelid = c.oid) as policies
          from pg_class c where c.oid = ${`public.${table}`}::regclass`;
        expect(open).toEqual({ rls: true, policies: 0 });
      });
    });

  test('an opening is written once: no change, no removal, no truncate', async () => {
    await rolledBack(async (tx) => {
      const admin = await userId(tx, USERS.admin.email);
      const member = await ownStaff(tx, 'سلمى تجربة');
      await tx`insert into public.staff_opens (member_id, what, opened_by)
        values (${member}, 'account', ${admin})`;
      const append = 'staff_opens_append_only';
      const change = () => tx`update public.staff_opens set what = 'account'`;
      expect(await refusal(tx, change)).toBe(append);
      expect(await refusal(tx, () => tx`delete from public.staff_opens`)).toBe(append);
      expect(await refusal(tx, () => tx`truncate public.staff_opens`)).toBe(append);
      const paper = () => tx`insert into public.staff_opens (member_id, what, opened_by)
        values (${member}, 'paper', ${admin})`;
      expect(await refusal(tx, paper)).toBe('staff_opens_subject_check');
    });
  });

  test('the bucket of the papers is private, with a size and a type limit', async () => {
    await rolledBack(async (tx) => {
      const [bucket] =
        await tx`select public, file_size_limit::int as size, allowed_mime_types as mimes
        from storage.buckets where id = 'staff-papers'`;
      expect(bucket).toEqual({
        public: false,
        size: 10485760,
        mimes: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
      });
    });
  });

  test('no client sees, adds or takes a file of the bucket, not even its own person', async () => {
    await rolledBack(async (tx) => {
      const login = await staffUser(tx, { tag: 'hr-bucket', role: 'teacher' });
      const member = await staff(tx, { login });
      const name = `${member}/11111111-1111-4111-8111-111111111111.pdf`;
      const put = (file: string) =>
        tx`insert into storage.objects (bucket_id, name) values ('staff-papers', ${file})`;
      const seen = () => tx`select name from storage.objects where bucket_id = 'staff-papers'`;
      const take = () => tx`update storage.objects set name = ${`${login}/taken.pdf`}
        where bucket_id = 'staff-papers' returning name`;
      await put(name);
      for (const who of [login, await userId(tx, USERS.admin.email)]) {
        expect([...(await as(tx, who, seen))]).toEqual([]);
        expect([...(await as(tx, who, take))]).toEqual([]);
        expect(await code(tx, () => as(tx, who, () => put(`${who}/own.pdf`)))).toBe(DENIED);
      }
    });
  });
});

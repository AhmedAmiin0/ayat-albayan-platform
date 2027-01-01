import type { PasswordReset, UserCreate } from '@ab/shared';
import type { Permission } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { errorCode, forbidden } from '@/common/http/errors';
import { ADMIN_ACTOR, row, setupUsers, type Link } from '@/modules/people/users/users.fakes';
import type { Actor } from '@/modules/people/users/users.rules';

// A teacher's staff file follows the teacher's login (docs/83-hr.md §4), so both ways of giving a
// teacher a login ask the rule of the staff file before anything is written. A new number, email
// or password lets somebody sign in as the person, so each of them asks it too.

const PAPERS: Permission = 'staff.papers';
const OFFICE: Actor = {
  id: ADMIN_ACTOR.id,
  permissions: ADMIN_ACTOR.permissions.filter((key) => key !== PAPERS),
};
const NEW_LOGIN: UserCreate = {
  ...{ email: 'new@example.com', full_name: 'علي أحمد', role: 'teacher', credential: 'generate' },
  linked_id: 'tt1',
};
const free = (kind: Link['kind'], id: string): Link => ({
  ...{ kind, id, name: `سجل ${id}`, code: null, profile_id: null },
});
const codeOf = (asked: Promise<unknown>) => asked.then(() => 'ok', errorCode);

function setup() {
  const kit = setupUsers(
    [row('admin1', 'admin'), row('sales1', 'sales')],
    [free('teacher', 'tt1'), free('student', 'ss1')],
  );
  const rule = (held: readonly Permission[]) =>
    held.includes(PAPERS)
      ? Promise.resolve()
      : Promise.reject(forbidden('permission_not_held', { permission: PAPERS }));
  kit.staffFiles.assertMayLink.mockImplementation(rule);
  kit.staffFiles.assertMayChangeSignIn.mockImplementation(rule);
  return kit;
}
const loginOf = ({ store }: ReturnType<typeof setup>, id: string) =>
  store.links.find((link) => link.id === id)?.profile_id;

describe('a login for a teacher with a staff file', () => {
  it('a new one is refused without staff.papers, and nothing is written', async () => {
    const kit = setup();
    expect(await codeOf(kit.creator.create(NEW_LOGIN, OFFICE))).toBe('permission_not_held');
    expect(kit.auth.users.size).toBe(0);
    expect([kit.store.rows.length, loginOf(kit, 'tt1')]).toEqual([2, null]);
    expect(kit.audit.record).not.toHaveBeenCalled();
  });

  it('one that is there already is refused too, and keeps its role', async () => {
    const kit = setup();
    const change = { role: 'teacher' as const, linked_id: 'tt1' };
    expect(await codeOf(kit.updater.update('sales1', change, OFFICE))).toBe('permission_not_held');
    expect(kit.store.rows.find(({ id }) => id === 'sales1')?.role).toBe('sales');
    expect(loginOf(kit, 'tt1')).toBeNull();
  });

  it('a login on file is asked too: the record of a teacher may bring it a number', async () => {
    const kit = setup();
    kit.staffFiles.assertMayLink.mockResolvedValue();
    const change = { role: 'teacher' as const, linked_id: 'tt1' };
    expect(await codeOf(kit.updater.update('sales1', change, OFFICE))).toBe('permission_not_held');
    expect([loginOf(kit, 'tt1'), kit.auth.calls, kit.store.synced]).toEqual([null, [], []]);
  });

  it('goes through with staff.papers, by either way', async () => {
    const made = setup();
    expect(await codeOf(made.creator.create(NEW_LOGIN, ADMIN_ACTOR))).toBe('ok');
    const moved = setup();
    const change = { role: 'teacher' as const, linked_id: 'tt1' };
    expect(await codeOf(moved.updater.update('sales1', change, ADMIN_ACTOR))).toBe('ok');
    expect([loginOf(made, 'tt1'), loginOf(moved, 'tt1')]).toEqual(['auth-1', 'sales1']);
  });

  it('asks nothing for a new teacher or for the record of a student', async () => {
    const kit = setup();
    const teacher = { display_name_ar: 'أحمد علي', gender: 'male' as const };
    const { linked_id: _, ...login } = NEW_LOGIN;
    expect(await codeOf(kit.creator.create({ ...login, new_teacher: teacher }, OFFICE))).toBe('ok');
    const student = { role: 'student' as const, linked_id: 'ss1' };
    expect(await codeOf(kit.updater.update('sales1', student, OFFICE))).toBe('ok');
    expect(kit.staffFiles.assertMayLink).not.toHaveBeenCalled();
  });
});

describe('another number or email for a login with a staff file', () => {
  const NUMBER = '+201000000001';
  const EMAIL = 'other@example.com';

  it.each([{ phone_e164: NUMBER }, { email: EMAIL }])('%o needs staff.papers', async (change) => {
    const kit = setup();
    const named = { ...change, full_name: 'اسم جديد' };
    expect(await codeOf(kit.updater.update('sales1', named, OFFICE))).toBe('permission_not_held');
    expect(kit.staffFiles.assertMayChangeSignIn).toHaveBeenCalledWith(OFFICE.permissions, 'sales1');
    expect(kit.store.rows.find(({ id }) => id === 'sales1')).toMatchObject({
      phone_e164: null,
      full_name: 'User sales1',
    });
    expect(kit.store.synced).toEqual([]);
    expect(kit.auth.calls).toEqual([]);
  });

  it('goes through with staff.papers', async () => {
    const kit = setup();
    const change = { phone_e164: NUMBER };
    expect(await codeOf(kit.updater.update('sales1', change, ADMIN_ACTOR))).toBe('ok');
    expect(kit.store.synced).toEqual([{ profileId: 'sales1', patch: change }]);
  });

  it('asks nothing when both stay, are not sent, or are their own', async () => {
    const { updater, staffFiles, store } = setup();
    const self = { ...OFFICE, id: 'sales1' };
    const email = store.rows.find(({ id }) => id === self.id)?.email ?? undefined;
    const same = { phone_e164: null, email };
    expect(await codeOf(updater.update('sales1', same, OFFICE))).toBe('ok');
    expect(await codeOf(updater.update('sales1', { full_name: 'اسم جديد' }, OFFICE))).toBe('ok');
    expect(await codeOf(updater.update(self.id, { phone_e164: NUMBER }, self))).toBe('ok');
    expect(staffFiles.assertMayChangeSignIn).not.toHaveBeenCalled();
  });
});

describe('a new password for a login with a staff file', () => {
  const ways: PasswordReset[] = [
    { credential: 'set', password: 'new-pass-123' },
    { credential: 'generate' },
    { credential: 'link' },
  ];

  it.each(ways)('$credential is refused without staff.papers, nothing changes', async (way) => {
    const kit = setup();
    const reset = kit.lifecycle.resetPassword('sales1', way, OFFICE);
    expect(await codeOf(reset)).toBe('permission_not_held');
    expect(kit.staffFiles.assertMayChangeSignIn).toHaveBeenCalledWith(OFFICE.permissions, 'sales1');
    expect(kit.auth.calls).toEqual([]);
    expect(kit.audit.record).not.toHaveBeenCalled();
  });

  it('goes through with staff.papers, and for oneself', async () => {
    const { lifecycle } = setup();
    const self = { ...OFFICE, id: 'sales1' };
    const reset = (actor: Actor) =>
      lifecycle.resetPassword('sales1', { credential: 'link' }, actor);
    expect(await codeOf(reset(ADMIN_ACTOR))).toBe('ok');
    expect(await codeOf(reset(self))).toBe('ok');
  });
});

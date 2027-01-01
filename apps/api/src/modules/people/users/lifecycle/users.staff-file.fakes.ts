// What both test files of the staff file's sign-in rule share (test-only): an office without
// staff.papers, a rule that asks for it, one free record of each kind.
import type { UserCreate } from '@ab/shared';
import type { Permission } from '@ab/catalog';
import { errorCode, forbidden } from '@/common/http/errors';
import { ADMIN_ACTOR, row, setupUsers, type Link } from '@/modules/people/users/users.fakes';
import type { Actor } from '@/modules/people/users/users.rules';

const PAPERS: Permission = 'staff.papers';
export const OFFICE: Actor = {
  id: ADMIN_ACTOR.id,
  permissions: ADMIN_ACTOR.permissions.filter((key) => key !== PAPERS),
};
export const NEW_LOGIN: UserCreate = {
  ...{ email: 'new@example.com', full_name: 'علي أحمد', role: 'teacher', credential: 'generate' },
  linked_id: 'tt1',
};
const free = (kind: Link['kind'], id: string): Link => ({
  ...{ kind, id, name: `سجل ${id}`, code: null, profile_id: null },
});
export const codeOf = (asked: Promise<unknown>) => asked.then(() => 'ok', errorCode);

export function setupStaffFiles() {
  const kit = setupUsers(
    [row('admin1', 'admin'), row('sales1', 'sales')],
    [free('teacher', 'tt1'), free('student', 'ss1'), free('guardian', 'gg1')],
  );
  const rule = (held: readonly Permission[]) =>
    held.includes(PAPERS)
      ? Promise.resolve()
      : Promise.reject(forbidden('permission_not_held', { permission: PAPERS }));
  kit.staffFiles.assertMayLink.mockImplementation(rule);
  kit.staffFiles.assertMayChangeSignIn.mockImplementation(rule);
  return kit;
}
export const loginOf = ({ store }: ReturnType<typeof setupStaffFiles>, id: string) =>
  store.links.find((link) => link.id === id)?.profile_id;

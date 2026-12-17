import { roleRoutes } from '@ab/catalog';
import { rolesQuery } from '@/ops/roles/role-calls';

test('the roles list is the route read: keyed by GET /roles, so a write prefix reaches it', () => {
  expect(rolesQuery.queryKey).toStrictEqual(roleRoutes.list.key.of({}));
  expect(rolesQuery.queryKey.slice(0, roleRoutes.list.key.all.length)).toEqual([
    ...roleRoutes.list.key.all,
  ]);
});

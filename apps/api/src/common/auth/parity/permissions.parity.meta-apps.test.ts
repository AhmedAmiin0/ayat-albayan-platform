import { systemPermissionsOf, USER_ROLES } from '@ab/catalog';
import { beforeAll, describe, expect, it } from 'vitest';
import { accessBefore, permissionKeys, walkRoutes, type RouteAccess } from './route-walk.test-util';

// docs/71 part 1: the reusable Meta app settings read with settings.read and change with
// numbers.manage, like the numbers they serve.
describe('«إعدادات فيسبوك» routes', () => {
  let routes: RouteAccess[];
  beforeAll(async () => {
    routes = await walkRoutes();
  }, 60_000);

  it('numbers.manage gates every write and the check; the list is settings.read', () => {
    const apps = routes.filter((r) => r.key.startsWith('MetaAppsController.'));
    const gated = apps.filter((r) => permissionKeys(r).includes('numbers.manage'));
    expect(gated.map((r) => r.key).sort()).toEqual([
      'MetaAppsController.check',
      'MetaAppsController.clearSecret',
      'MetaAppsController.create',
      'MetaAppsController.remove',
      'MetaAppsController.setSecret',
      'MetaAppsController.update',
    ]);
    const list = apps.filter((r) => r.key === 'MetaAppsController.list');
    expect(list.map(permissionKeys)).toEqual([['settings.read']]);
  });

  it('only the system admin holds numbers.manage; the frozen table records each route', () => {
    const holders = USER_ROLES.filter((who) => systemPermissionsOf(who).includes('numbers.manage'));
    expect(holders).toEqual(['admin']);
    expect(accessBefore()['MetaAppsController.check']).toEqual(['admin']);
  });
});

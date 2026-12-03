import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { rolesTabSearch, rolesTabSearchOf, rolesTabs } from '@/features/people/roles/RolesPage';

const P = t.permissions.page;

describe('roles ?tab= (docs/66 §1, UX-R2-19)', () => {
  it('reads users, drops anything else to the default', () => {
    expect(rolesTabSearch.parse({ tab: 'users' })).toEqual({ tab: 'users' });
    expect(rolesTabSearch.parse({ tab: 'nope' })).toEqual({ tab: undefined });
    expect(rolesTabSearch.parse({ tab: 3 })).toEqual({ tab: undefined });
    expect(rolesTabSearch.parse({})).toEqual({ tab: undefined });
  });

  it('the default tab leaves ?tab= out', () => {
    expect(rolesTabSearchOf('roles')).toEqual({ tab: undefined });
    expect(rolesTabSearchOf('users')).toEqual({ tab: 'users' });
  });

  it('each tab counts its rows once they are loaded', () => {
    const tabs = rolesTabs({ roles: 3, users: 5 });
    expect(tabs.map((tab) => [tab.label, tab.count])).toEqual([
      [P.roles, 3],
      [P.users, 5],
    ]);
    expect(rolesTabs({}).map((tab) => tab.count)).toEqual([undefined, undefined]);
  });
});

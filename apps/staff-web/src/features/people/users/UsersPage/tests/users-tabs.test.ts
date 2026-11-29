import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { usersTabSearch, usersTabSearchOf, usersTabs } from '@/features/people/users/UsersPage';

describe('users ?tab= (docs/66 §1)', () => {
  it('reads online, drops anything else to the default', () => {
    expect(usersTabSearch.parse({ tab: 'online' })).toEqual({ tab: 'online' });
    expect(usersTabSearch.parse({ tab: 'nope' })).toEqual({ tab: undefined });
    expect(usersTabSearch.parse({})).toEqual({ tab: undefined });
  });

  it('the default tab leaves ?tab= out', () => {
    expect(usersTabSearchOf('accounts')).toEqual({ tab: undefined });
    expect(usersTabSearchOf('online')).toEqual({ tab: 'online' });
  });

  it('the online tab counts who is online now', () => {
    expect(usersTabs(2).map((tab) => [tab.label, tab.count])).toEqual([
      [t.users.tabs.accounts, undefined],
      [t.users.tabs.online, 2],
    ]);
  });
});

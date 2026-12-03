import { TabPanel, Tabs, t } from '@ab/web-kit';
import { StaffPresenceBody } from '@/features/platform/presence';
import { UsersAccounts } from '@/features/people/users/UsersPage/UsersAccounts';
import { USERS_TABS_ID } from '@/features/people/users/UsersPage/users-tabs';
import type { UsersPanelsProps } from './UsersPanels.types';

export function UsersPanels({ tabs, panel, onTab, accounts, presence }: UsersPanelsProps) {
  return (
    <>
      <Tabs
        label={t.users.tabs.label}
        tabs={tabs}
        value={panel}
        onChange={onTab}
        idPrefix={USERS_TABS_ID}
      />
      <TabPanel idPrefix={USERS_TABS_ID} value={panel}>
        {panel === 'accounts' && <UsersAccounts {...accounts} />}
        {panel === 'online' && (
          <StaffPresenceBody query={presence.query} rows={presence.rows} clock={presence.clock} />
        )}
      </TabPanel>
    </>
  );
}

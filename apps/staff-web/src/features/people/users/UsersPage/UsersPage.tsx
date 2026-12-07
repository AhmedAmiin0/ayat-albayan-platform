import { Button, Cartouche, Icon, PageHead, TabPanel, Tabs, Toast, t } from '@ab/web-kit';
import { StaffPresenceBody } from '@/features/platform/presence';
import { CreateUserDialog } from '@/features/people/users/create/CreateUserDialog';
import { UserDetailDialog } from '@/features/people/users/edit/UserDetailDialog';
import { UsersAccounts } from './UsersAccounts';
import type { UsersPageProps } from './UsersPage.types';
import { USERS_TABS_ID } from './users-tabs';
import { useUsersPage } from './use-users-page';

/** An admin switches between the accounts and who is online now: one list per view. */
export function UsersPage(props: UsersPageProps) {
  const v = useUsersPage(props);
  const { presence } = v;
  return (
    <>
      <PageHead>
        <Cartouche>{t.users.title}</Cartouche>
        {v.count && <span className="text-sm text-ink-3 tabular-nums">{v.count}</span>}
        {v.canWrite && (
          <div className="ms-auto flex gap-2.5 max-sm:w-full max-sm:[&>*]:flex-1">
            <Button onClick={v.startCreate}>
              <Icon name="plus" />
              {t.users.new}
            </Button>
          </div>
        )}
      </PageHead>
      {presence.shown && (
        <>
          <Tabs
            label={t.users.tabs.label}
            tabs={v.tabs}
            value={v.panel}
            onChange={props.onTab}
            idPrefix={USERS_TABS_ID}
          />
          <TabPanel idPrefix={USERS_TABS_ID} value={v.panel}>
            {v.panel === 'accounts' && <UsersAccounts {...v.accounts} />}
            {v.panel === 'online' && (
              <StaffPresenceBody
                query={presence.query}
                rows={presence.rows}
                clock={presence.clock}
              />
            )}
          </TabPanel>
        </>
      )}
      {!presence.shown && <UsersAccounts {...v.accounts} />}
      {v.creating && <CreateUserDialog onClose={v.stopCreate} />}
      {v.opened && (
        <UserDetailDialog
          userId={v.opened}
          canWrite={v.canWrite}
          onClose={v.close}
          onDone={v.done}
        />
      )}
      {v.notice && <Toast key={v.notice} message={v.notice} onDismiss={v.dismiss} />}
    </>
  );
}

import {
  Button,
  Cartouche,
  FormAlert,
  ListSkeleton,
  PageHead,
  TabPanel,
  Tabs,
  t,
} from '@ab/web-kit';
import { RoleDialog } from '@/features/people/roles/RoleDialog';
import { RolesList } from '@/features/people/roles/RolesList';
import { UsersList } from '@/features/people/roles/UsersList';
import type { RolesPageProps } from './RolesPage.types';
import { ROLES_TABS_ID } from './roles-tabs';
import { useRolesPage } from './use-roles-page';

const P = t.permissions.page;

/** The roles and who holds them, one list per tab. */
export function RolesPage({ tab, onTab }: RolesPageProps) {
  const v = useRolesPage({ tab });
  return (
    <>
      <PageHead>
        <Cartouche>{P.title}</Cartouche>
        <Button type="button" className="ms-auto" onClick={v.create}>
          {P.newRole}
        </Button>
      </PageHead>
      {v.failed && (
        <FormAlert className="mb-3">
          {t.common.loadFailed}{' '}
          <Button type="button" variant="secondary" size="sm" onClick={v.retry}>
            {t.common.retry}
          </Button>
        </FormAlert>
      )}
      <Tabs label={P.title} tabs={v.tabs} value={tab} onChange={onTab} idPrefix={ROLES_TABS_ID} />
      <TabPanel idPrefix={ROLES_TABS_ID} value={tab}>
        {v.loading && <ListSkeleton />}
        {v.rolesList && <RolesList roles={v.rolesList} onEdit={v.edit} />}
        {v.usersList && <UsersList {...v.usersList} />}
      </TabPanel>
      {v.editing !== undefined && <RoleDialog role={v.editing} onClose={v.close} />}
    </>
  );
}

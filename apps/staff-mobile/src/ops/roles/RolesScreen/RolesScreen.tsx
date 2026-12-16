import { ErrorState, LazyList, Note, Screen, SkeletonCard, t } from '@ab/mobile-kit';
import { SubScreenHeader } from '@/ops/shared/SubScreenHeader';
import { RoleItem } from './RoleItem';
import { useRolesScreen } from './use-roles-screen';

/** Roles are created, renamed and deleted on the website; the phone edits grants. */
export function RolesScreen() {
  const v = useRolesScreen();
  return (
    <Screen list>
      <SubScreenHeader title={t.permissions.page.title} />
      {v.loading ? <SkeletonCard /> : null}
      {v.failed ? <ErrorState onRetry={v.retry} /> : null}
      {v.roles ? (
        <LazyList
          data={v.roles}
          keyExtractor={(role) => role.id}
          renderItem={({ item }) => <RoleItem role={item} />}
          ListHeaderComponent={<Note>{t.permissions.mobile.intro}</Note>}
        />
      ) : null}
    </Screen>
  );
}

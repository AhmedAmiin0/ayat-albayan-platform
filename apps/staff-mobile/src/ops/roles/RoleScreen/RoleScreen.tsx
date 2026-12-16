import {
  BackButton,
  EmptyState,
  ErrorState,
  Screen,
  ScreenHeader,
  SkeletonCard,
  t,
} from '@ab/mobile-kit';
import { RoleGrants } from './RoleGrants';
import { useRoleScreen } from './use-role-screen';

/** One role's grants (roles.manage); names and base role change on the website. */
export function RoleScreen() {
  const v = useRoleScreen();
  return (
    <Screen list>
      <ScreenHeader
        title={v.title}
        subtitle={v.subtitle}
        leading={<BackButton onPress={v.back} />}
      />
      {v.loading ? <SkeletonCard /> : null}
      {v.failed ? <ErrorState onRetry={v.retry} /> : null}
      {v.missing ? <EmptyState title={t.permissions.mobile.notFound} /> : null}
      {v.role ? <RoleGrants key={v.role.id} role={v.role} /> : null}
    </Screen>
  );
}

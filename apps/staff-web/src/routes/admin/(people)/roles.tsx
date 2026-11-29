import { createFileRoute } from '@tanstack/react-router';
import { RolesPage, rolesTabSearch, rolesTabSearchOf } from '@/features/people/roles/RolesPage';

/** Needs roles.manage; the /admin layout checks it before loading. `?tab=` picks the view. */
export const Route = createFileRoute('/admin/(people)/roles')({
  validateSearch: (search: Record<string, unknown>) => rolesTabSearch.parse(search),
  component: AdminRoles,
});

function AdminRoles() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  return (
    <RolesPage
      tab={search.tab ?? 'roles'}
      onTab={(tab) => void navigate({ search: rolesTabSearchOf(tab), replace: true })}
    />
  );
}

import { createFileRoute } from '@tanstack/react-router';
import { UsersPage, usersTabSearch, usersTabSearchOf } from '@/features/people/users/UsersPage';

/** Needs users.read; the /admin layout checks it before loading. `?tab=` picks the view. */
export const Route = createFileRoute('/admin/(people)/users')({
  validateSearch: (search: Record<string, unknown>) => usersTabSearch.parse(search),
  component: AdminUsers,
});

function AdminUsers() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  return (
    <UsersPage
      tab={search.tab ?? 'accounts'}
      onTab={(tab) => void navigate({ search: usersTabSearchOf(tab), replace: true })}
    />
  );
}

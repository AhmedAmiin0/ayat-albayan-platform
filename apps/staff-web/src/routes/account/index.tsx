import { createFileRoute } from '@tanstack/react-router';
import {
  AccountPage,
  accountTabSearch,
  accountTabSearchOf,
} from '@/features/people/account/AccountPage';

/** `?tab=` picks profile, security or appearance. */
export const Route = createFileRoute('/account/')({
  validateSearch: (search: Record<string, unknown>) => accountTabSearch.parse(search),
  component: Account,
});

function Account() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  return (
    <AccountPage
      tab={search.tab ?? 'profile'}
      onTab={(tab) => void navigate({ search: accountTabSearchOf(tab), replace: true })}
    />
  );
}

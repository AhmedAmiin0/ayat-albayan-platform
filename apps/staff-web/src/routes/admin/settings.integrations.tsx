import { createFileRoute, redirect } from '@tanstack/react-router';
import {
  oauthReturnRedirect,
  parseOauthReturnSearch,
} from '@/features/platform/settings/pages/page-search';
import { IntegrationsGuardedPage } from '@/features/platform/settings/pages/IntegrationsGuardedPage';
import { integrationsTabSearch, integrationsTabSearchOf } from '@/features/platform/integrations';

/** The OAuth return (`?google=`) belongs to the Google sync page: redirect with the query. */
export const Route = createFileRoute('/admin/settings/integrations')({
  validateSearch: (search: Record<string, unknown>) => ({
    ...parseOauthReturnSearch(search),
    ...integrationsTabSearch.parse(search),
  }),
  beforeLoad: ({ search }) => {
    const to = oauthReturnRedirect(search);
    if (to) redirect({ ...to, throw: true });
  },
  component: AdminIntegrations,
});

function AdminIntegrations() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  return (
    <IntegrationsGuardedPage
      tab={search.tab ?? 'live'}
      onTab={(tab) => void navigate({ search: integrationsTabSearchOf(tab), replace: true })}
    />
  );
}

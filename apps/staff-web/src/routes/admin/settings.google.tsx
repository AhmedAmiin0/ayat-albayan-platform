import { createFileRoute } from '@tanstack/react-router';
import { googleTabSearch, googleTabSearchOf } from '@/features/platform/google-sync';
import { GooglePage } from '@/features/platform/settings/pages/GooglePage';
import { parseOauthReturnSearch } from '@/features/platform/settings/pages/page-search';

/** docs/26b §3: shows the OAuth return note (`?google=`) once, then clears the query; `?tab=`. */
export const Route = createFileRoute('/admin/settings/google')({
  validateSearch: (search: Record<string, unknown>) => ({
    ...parseOauthReturnSearch(search),
    ...googleTabSearch.parse(search),
  }),
  component: AdminGoogle,
});

function AdminGoogle() {
  const navigate = Route.useNavigate();
  const search = Route.useSearch();
  return (
    <GooglePage
      tab={search.tab ?? 'connection'}
      onTab={(tab) => void navigate({ search: googleTabSearchOf(tab), replace: true })}
    />
  );
}

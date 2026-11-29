import { createFileRoute } from '@tanstack/react-router';
import { linkDetailSearch, ShortLinkDetailPage } from '@/features/platform/short-links';

/** /admin/short-links/<code>: one link, its QR, its recipients or visitors by ?tab= (docs/19). */
export const Route = createFileRoute('/admin/short-links/$code')({
  validateSearch: linkDetailSearch,
  component: AdminShortLink,
});

function AdminShortLink() {
  const navigate = Route.useNavigate();
  return (
    <ShortLinkDetailPage
      section="admin"
      code={Route.useParams().code}
      tab={Route.useSearch().tab ?? 'recipients'}
      onTab={(tab) =>
        void navigate({ search: { tab: tab === 'recipients' ? undefined : tab }, replace: true })
      }
    />
  );
}

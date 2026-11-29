import { createFileRoute } from '@tanstack/react-router';
import { linkDetailSearch, ShortLinkDetailPage } from '@/features/platform/short-links';

/** /sales/short-links/<code>: one of the salesperson's links, one list per ?tab= (docs/19). */
export const Route = createFileRoute('/sales/short-links/$code')({
  validateSearch: linkDetailSearch,
  component: SalesShortLink,
});

function SalesShortLink() {
  const navigate = Route.useNavigate();
  return (
    <ShortLinkDetailPage
      section="sales"
      code={Route.useParams().code}
      tab={Route.useSearch().tab ?? 'recipients'}
      onTab={(tab) =>
        void navigate({ search: { tab: tab === 'recipients' ? undefined : tab }, replace: true })
      }
    />
  );
}

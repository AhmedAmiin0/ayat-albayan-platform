import { createFileRoute } from '@tanstack/react-router';
import { CampaignPage } from '@/features/crm/campaigns';

/** /admin/campaigns/:id: a draft's wizard, else its report. */
export const Route = createFileRoute('/admin/(crm)/campaigns/$id')({
  component: AdminCampaignRoute,
});

function AdminCampaignRoute() {
  const { id } = Route.useParams();
  return <CampaignPage id={id} />;
}

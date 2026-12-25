import { createFileRoute } from '@tanstack/react-router';
import { CampaignsPage } from '@/features/crm/campaigns';

/** /admin/campaigns: Campaigns (broadcast.send; not found while the section is off). */
export const Route = createFileRoute('/admin/(crm)/campaigns/')({
  component: CampaignsPage,
});

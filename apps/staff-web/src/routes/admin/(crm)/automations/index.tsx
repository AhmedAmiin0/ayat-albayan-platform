import { createFileRoute } from '@tanstack/react-router';
import { AutomationsPage } from '@/features/crm/automations';

/** /admin/automations: the automations list (automation.manage; not found while off). */
export const Route = createFileRoute('/admin/(crm)/automations/')({
  component: AutomationsPage,
});

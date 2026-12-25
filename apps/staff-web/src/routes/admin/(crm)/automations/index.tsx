import { createFileRoute } from '@tanstack/react-router';
import { AutomationsPage } from '@/features/crm/automations';

/** /admin/automations: «الأتمتة» (automation.manage; not found while the section is off). */
export const Route = createFileRoute('/admin/(crm)/automations/')({
  component: AutomationsPage,
});

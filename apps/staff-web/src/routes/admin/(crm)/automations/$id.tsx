import { createFileRoute } from '@tanstack/react-router';
import { AutomationEditor } from '@/features/crm/automations';

/** /admin/automations/:id: one automation's steps, run log and settings. */
export const Route = createFileRoute('/admin/(crm)/automations/$id')({
  component: AutomationRoute,
});

function AutomationRoute() {
  const { id } = Route.useParams();
  return <AutomationEditor key={id} id={id} />;
}

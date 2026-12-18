import { createFileRoute } from '@tanstack/react-router';
import { CrmSectionsPage } from '@/features/platform/settings';

/** /admin/settings/crm-sections: the communication sections page (docs/77 §5). */
export const Route = createFileRoute('/admin/settings/crm-sections')({
  component: CrmSectionsPage,
});

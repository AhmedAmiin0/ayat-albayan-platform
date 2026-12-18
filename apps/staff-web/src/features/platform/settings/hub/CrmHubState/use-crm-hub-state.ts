import { crmSectionsOn } from '@ab/shared';
import { useQuery } from '@tanstack/react-query';
import { t } from '@ab/web-kit';
import { sectionsQuery } from '@/features/platform/settings/pages/CrmSectionsPage';

export function useCrmHubState(): string | null {
  const view = useQuery(sectionsQuery);
  if (!view.isSuccess) return null;
  const { on, total } = crmSectionsOn(view.data);
  return t.crmSections.hubState.replace('{count}', String(on)).replace('{total}', String(total));
}

import type { CrmSection } from '@ab/settings';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@ab/web-kit';
import { sectionCalls, sectionsQuery } from './crm-sections-api';
import { sectionErrorText } from './crm-sections-text';
import type { CrmSectionsActions } from './CrmSectionsPage.types';

export function useCrmSectionsPage() {
  const client = useQueryClient();
  const { can } = usePermissions();
  const save = useMutation({
    mutationFn: (toggle: { section: CrmSection; on: boolean }) => sectionCalls.save(toggle),
    onSuccess: (view) => client.setQueryData(sectionsQuery.queryKey, view),
  });
  const actions: CrmSectionsActions = {
    canWrite: can('settings.write'),
    saving: save.isPending ? save.variables.section : null,
    onToggle: (section, on) => save.mutate({ section, on }),
  };
  return {
    view: useQuery(sectionsQuery),
    actions,
    error: save.isError ? sectionErrorText(save.error) : undefined,
  };
}

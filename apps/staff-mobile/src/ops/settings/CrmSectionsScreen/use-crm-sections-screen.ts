import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { useHolds } from '@ab/mobile-kit';
import type { CrmSectionsView } from '@ab/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { backWithin } from '@/core/nav/back-within';
import { crmSections, crmSectionsQuery } from './crm-sections-calls';
import { crmErrorText, crmSummary } from './crm-section-words';
import type { CrmSectionsScreenState } from './CrmSectionsScreen.types';

export function useCrmSectionsScreen(): CrmSectionsScreenState {
  const client = useQueryClient();
  const query = useQuery(crmSectionsQuery);
  const writes = useHolds('settings.write');
  const save = useMutation({
    mutationFn: crmSections.save,
    onSuccess: (answer: CrmSectionsView) => {
      client.setQueryData<CrmSectionsView>(crmSectionsQuery.queryKey, answer);
      void client.invalidateQueries({ queryKey: PUBLIC_CONFIG_QUERY_KEY });
    },
  });
  return {
    back: () => backWithin('/more'),
    view: query.data,
    loading: query.isPending,
    failed: !query.data && query.isError,
    retry: () => void query.refetch(),
    summary: query.data ? crmSummary(query.data) : undefined,
    canWrite: writes && !save.isPending,
    error: save.isError ? crmErrorText(save.error) : undefined,
    onToggle: (section, on) => save.mutate({ section, on }),
  };
}

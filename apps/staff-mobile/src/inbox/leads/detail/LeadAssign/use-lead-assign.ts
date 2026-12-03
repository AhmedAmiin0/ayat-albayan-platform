import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePermissions, t, pathKey, type, useTheme } from '@ab/mobile-kit';
import type { LeadView } from '@ab/shared';
import { leadKeys } from '@/core/lib/keys';
import { assignLead, useSalesPeople } from '@/inbox/leads/detail/use-sales-people';
import { assignItems, NONE } from './assign-items';

export function useLeadAssign(lead: LeadView) {
  const can = usePermissions();
  const client = useQueryClient();
  const allowed = can('leads.assign');
  const { people, isError, refetch } = useSalesPeople(allowed);
  const save = useMutation({
    mutationFn: (profileId: string | null) => assignLead({ leadId: lead.id, profileId }),
    onSuccess: (_done, profileId) => {
      const name = people.find((p) => p.id === profileId)?.name ?? null;
      const next = { ...lead, assigned_to: profileId, assigned_to_name: name };
      client.setQueryData<LeadView>(leadKeys.one(lead.id), next);
      void client.invalidateQueries({ queryKey: leadKeys.lists });
      void client.invalidateQueries({ queryKey: pathKey('/sales/people') });
    },
  });
  const { color } = useTheme();
  const current = lead.assigned_to ?? NONE;
  return {
    allowed,
    isError,
    retry: () => void refetch(),
    save,
    current,
    items: assignItems(lead, people).map((i) => ({ ...i, disabled: save.isPending })),
    label: t.sales.assign.rowLabel.replace('{name}', lead.name ?? lead.phone_e164),
    onChange: (id: string) => id !== current && save.mutate(id || null),
    titleStyle: { fontFamily: type.ui[600], fontSize: type.size.sm, color: color.ink2 },
    savedStyle: { fontSize: type.size.xs, color: color.ink2 },
  };
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId } from 'react';
import { Select, t } from '@ab/web-kit';
import { assignLead, salesPeopleQuery } from '@/features/sales/sales/api';
import type { LeadListItem } from '@ab/shared';
import { leadKeys, salesKeys } from '@/features/sales/keys';

// A list only: a test double or an older answer may hand back something else.
const ownersOf = <T,>(data: T[] | undefined): T[] => (Array.isArray(data) ? data : []);

const rowLabel = (lead: LeadListItem) =>
  t.sales.assign.rowLabel.replace('{name}', lead.name ?? lead.phone_e164);

export function LeadAssignSelect({ lead }: { lead: LeadListItem }) {
  const queryClient = useQueryClient();
  const people = useQuery(salesPeopleQuery);
  const options = ownersOf(people.data);
  const save = useMutation({
    mutationFn: assignLead,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: leadKeys.all }),
        queryClient.invalidateQueries({ queryKey: salesKeys.people() }),
      ]),
  });
  const current = lead.assigned_to ?? '';
  const known = !current || options.some((p) => p.id === current);
  const errorId = useId();
  return (
    <span className="grid gap-1">
      <Select
        aria-label={rowLabel(lead)}
        value={current}
        disabled={save.isPending}
        aria-invalid={save.isError || undefined}
        aria-describedby={save.isError ? errorId : undefined}
        onChange={(e) => save.mutate({ leadId: lead.id, profileId: e.target.value || null })}
        className="h-9 min-w-0 text-xs"
      >
        <option value="">{t.sales.assign.none}</option>
        {!known && <option value={current}>{lead.assigned_to_name ?? current}</option>}
        {options.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </Select>
      {save.isError && (
        <span id={errorId} role="alert" className="text-xs text-danger">
          {t.sales.assign.failed}
        </span>
      )}
    </span>
  );
}

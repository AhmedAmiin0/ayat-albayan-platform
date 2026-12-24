import { allowedNextStatuses, type LeadStatus } from '@ab/catalog';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { Button, Select, t } from '@ab/web-kit';
import { apiErrorCode } from '@ab/client-core';
import { changeLeadStatus, type InboxLead } from '@/features/messaging/inbox/api/api';
import { threadKeys } from '@/features/messaging/inbox/api/keys';
import { leadKeys } from '@/features/sales/keys';

export interface LeadStatusChangeProps {
  lead: InboxLead;
  onDone: (message: string, tone?: 'error') => void;
}

/** Only the moves the API's own table allows (R-LEAD-01); none left (converted) shows nothing. */
export function LeadStatusChange({ lead, onDone }: LeadStatusChangeProps) {
  const queryClient = useQueryClient();
  const [to, setTo] = useState<LeadStatus | ''>('');
  const selectId = useId();
  const next = allowedNextStatuses(lead.status);
  const change = useMutation({
    mutationFn: changeLeadStatus,
    onSuccess: async () => {
      setTo('');
      onDone(t.inbox.statusSaved);
      await queryClient.invalidateQueries({ queryKey: leadKeys.all });
      await queryClient.invalidateQueries({ queryKey: threadKeys.all });
    },
    onError: (e) =>
      onDone(
        apiErrorCode(e) === 'invalid_transition' ? t.leads.invalidTransition : t.common.error,
        'error',
      ),
  });

  if (next.length === 0) return null;
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (to) change.mutate({ id: lead.id, status: to });
      }}
    >
      {/* Label linked by id, not wrapping: a wrapped select puts its shown option into the name. */}
      <div className="grid min-w-0 flex-1 gap-1.5 text-sm font-semibold">
        <label htmlFor={selectId}>{t.leads.changeStatus}</label>
        <Select
          id={selectId}
          value={to}
          onChange={(e) => setTo(next.find((s) => s === e.target.value) ?? '')}
        >
          <option value="">{t.enums.leadStatus[lead.status]}</option>
          {next.map((s) => (
            <option key={s} value={s}>
              {t.enums.leadStatus[s]}
            </option>
          ))}
        </Select>
      </div>
      <Button type="submit" variant="secondary" disabled={!to || change.isPending}>
        {change.isPending ? t.common.saving : t.inbox.applyStatus}
      </Button>
    </form>
  );
}

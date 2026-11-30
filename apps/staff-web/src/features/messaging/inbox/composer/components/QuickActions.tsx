import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Button, buttonVariants, Icon, t } from '@ab/web-kit';
import { reclassifyLead, ReclassifyConfirm } from '@/features/sales/leads';
import { applicantKeys, leadKeys } from '@/features/sales/keys';
import type { InboxLead } from '@/features/messaging/inbox/api/api';
import { threadKeys } from '@/features/messaging/inbox/api/keys';
import { LeadStatusChange } from '@/features/messaging/inbox/lead/LeadStatusChange';
import { LeadBookLinks } from './LeadBookLinks';
import { LinkFamilyAction } from './LinkFamilyAction';

export interface QuickActionsProps {
  lead: InboxLead;
  onDone: (message: string, tone?: 'error') => void;
}

const linkClass = buttonVariants({ variant: 'secondary', className: 'justify-self-start' });

/** Next steps from the thread (R-LEAD-04, R-LEAD-06, R-SUB-01); linking needs a familyless chat. */
export function QuickActions({ lead, onDone }: QuickActionsProps) {
  const queryClient = useQueryClient();
  const [confirming, setConfirming] = useState(false);
  const reclassify = useMutation({
    mutationFn: reclassifyLead,
    onSuccess: async () => {
      setConfirming(false);
      onDone(t.leads.reclassified);
      for (const queryKey of [leadKeys.all, threadKeys.all, applicantKeys.all])
        await queryClient.invalidateQueries({ queryKey });
    },
    onError: () => onDone(t.common.error, 'error'),
  });

  return (
    <div className="grid gap-3">
      <h3 className="text-sm font-semibold">{t.common.actions}</h3>
      <LeadBookLinks lead={lead} className={linkClass} />
      <LinkFamilyAction leadId={lead.id} phone={lead.phone_e164} onDone={onDone} />
      <LeadStatusChange lead={lead} onDone={onDone} />
      <Button
        variant="ghost"
        size="sm"
        className="justify-self-start"
        aria-expanded={confirming}
        onClick={() => setConfirming(true)}
      >
        <Icon name="brief" />
        {t.leads.reclassifyAsApplicant}
      </Button>
      {confirming && (
        <div>
          <ReclassifyConfirm
            busy={reclassify.isPending}
            onKeep={() => setConfirming(false)}
            onMove={() => reclassify.mutate(lead.id)}
          />
        </div>
      )}
    </div>
  );
}

import { Link } from '@tanstack/react-router';
import { Icon, IconButton, iconButtonClass, t } from '@ab/web-kit';
import type { LeadActionsProps } from './LeadActions.types';
import { isBookableLead } from '@/features/sales/leads/list/LeadListItem/lead-row';

/** Reply in the inbox, book a trial while the lead is open, and reclassify. */
export function LeadActions({ lead, who, confirming, askRef, onAsk }: LeadActionsProps) {
  return (
    <div className="col-start-3 row-start-1 flex justify-end gap-1 sm:col-start-5">
      <Link
        to="/admin/inbox"
        search={{ phone: lead.phone_e164, page: 1 }}
        aria-label={t.inbox.openThread.replace('{name}', who)}
        title={t.leads.reply}
        className={iconButtonClass}
      >
        <Icon name="chat" />
      </Link>
      {isBookableLead(lead) && (
        <Link
          to="/admin/book"
          search={{ leadId: lead.id, phone: lead.phone_e164, name: lead.name ?? undefined }}
          aria-label={t.booking.trialFor.replace('{name}', who)}
          title={t.booking.trialTitle}
          className={iconButtonClass}
        >
          <Icon name="calendar" />
        </Link>
      )}
      <IconButton
        ref={askRef}
        label={t.leads.reclassifyRow.replace('{name}', who)}
        aria-expanded={confirming}
        onClick={onAsk}
      >
        <Icon name="brief" />
      </IconButton>
    </div>
  );
}

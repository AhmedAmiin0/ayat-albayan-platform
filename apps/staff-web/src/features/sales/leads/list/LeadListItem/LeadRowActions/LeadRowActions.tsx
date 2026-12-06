import { Link } from '@tanstack/react-router';
import { Icon, IconButton, iconButtonClass, t } from '@ab/web-kit';
import type { LeadRowActionsProps } from './LeadRowActions.types';

export function LeadRowActions({ lead, row, confirming, onAsk }: LeadRowActionsProps) {
  return (
    <div className="col-start-3 row-start-1 flex justify-end gap-1 sm:col-start-5">
      <Link
        to="/admin/inbox"
        search={{ phone: lead.phone_e164, page: 1 }}
        aria-label={t.inbox.openThread.replace('{name}', row.who)}
        title={t.leads.reply}
        className={iconButtonClass}
      >
        <Icon name="chat" />
      </Link>
      {row.canBook && (
        <Link
          to="/admin/book"
          search={{ leadId: lead.id, phone: lead.phone_e164, name: lead.name ?? undefined }}
          aria-label={t.booking.trialFor.replace('{name}', row.who)}
          title={t.booking.trialTitle}
          className={iconButtonClass}
        >
          <Icon name="calendar" />
        </Link>
      )}
      <IconButton
        ref={row.ask}
        label={t.leads.reclassifyRow.replace('{name}', row.who)}
        aria-expanded={confirming}
        onClick={onAsk}
      >
        <Icon name="brief" />
      </IconButton>
    </div>
  );
}

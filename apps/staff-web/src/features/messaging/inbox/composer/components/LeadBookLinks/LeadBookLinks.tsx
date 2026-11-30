import { Link } from '@tanstack/react-router';
import { Icon, t } from '@ab/web-kit';
import type { LeadBookLinksProps } from './LeadBookLinks.types';

/** Trial booking for an open lead, and a subscription for any lead not lost. */
export function LeadBookLinks({ lead, className }: LeadBookLinksProps) {
  const open = lead.status !== 'converted' && lead.status !== 'lost';
  // A converted lead on this number has no family here yet, so it can still subscribe.
  const subscribe = lead.status !== 'lost';
  const book = { leadId: lead.id, phone: lead.phone_e164, name: lead.name ?? undefined };
  return (
    <>
      {open && (
        <Link to="/admin/book" search={book} className={className}>
          <Icon name="calendar" />
          {t.booking.trialTitle}
        </Link>
      )}
      {subscribe && (
        <Link to="/admin/book" search={{ ...book, pkg: '8' }} className={className}>
          <Icon name="card" />
          {t.inbox.subscription.subscribe}
        </Link>
      )}
    </>
  );
}

import { formatPhone } from '@ab/core';
import { Ltr, t } from '@ab/web-kit';
import { formatAge } from '@/features/sales/leads/format';
import type { LeadHeadlineProps } from './LeadHeadline.types';

/** Name (or number), number, source and age of one lead. */
export function LeadHeadline({ lead, createdTitle }: LeadHeadlineProps) {
  return (
    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
      <span className="font-semibold">
        {lead.name ?? <Ltr>{formatPhone(lead.phone_e164)}</Ltr>}
      </span>
      {lead.name && <Ltr className="text-2xs text-ink-3">{formatPhone(lead.phone_e164)}</Ltr>}
      <span className="text-2xs text-ink-3">{t.enums.leadSource[lead.source]}</span>
      <time
        dateTime={lead.created_at}
        title={createdTitle}
        className="ms-auto whitespace-nowrap text-2xs text-ink-3 tabular-nums"
      >
        {formatAge(lead.created_at)}
      </time>
    </div>
  );
}

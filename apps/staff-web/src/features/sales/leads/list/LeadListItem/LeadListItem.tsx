import { leadStatusStyle } from '@ab/money';
import { Avatar, StatusChip, t, cn } from '@ab/web-kit';
import { LeadAssignSelect } from '@/features/sales/leads/list/LeadAssignSelect';
import { ReclassifyConfirm } from '@/features/sales/leads/list/ReclassifyConfirm';
import { LeadActions } from './LeadActions';
import { LeadHeadline } from './LeadHeadline';
import { leadGridClass } from './lead-row';
import type { LeadListItemProps } from './LeadListItem.types';
import { useLeadListItem } from './use-lead-list-item';

export function LeadListItem({ lead, confirming, busy, onAsk, onKeep, onMove }: LeadListItemProps) {
  const { ask, who, createdTitle, keep } = useLeadListItem({ lead, onKeep });
  return (
    <li
      className={cn(
        'grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 border-b border-rule px-2.5 py-3 transition-colors duration-[120ms]',
        leadGridClass,
        confirming ? 'bg-gold-wash/50' : 'hover:bg-sunk/75',
      )}
    >
      <Avatar
        name={lead.name ?? ''}
        id={lead.phone_e164}
        size="md"
        decorative
        className="row-span-2 sm:row-span-1"
      />
      <LeadHeadline lead={lead} createdTitle={createdTitle} />
      <div className="col-start-2 row-start-2 sm:col-start-3 sm:row-start-1">
        <StatusChip {...leadStatusStyle[lead.status]} label={t.enums.leadStatus[lead.status]} />
      </div>
      <div className="col-start-2 row-start-3 sm:col-start-4 sm:row-start-1">
        <LeadAssignSelect lead={lead} />
      </div>
      <LeadActions lead={lead} who={who} confirming={confirming} askRef={ask} onAsk={onAsk} />
      {confirming && <ReclassifyConfirm busy={busy} onMove={onMove} onKeep={keep} />}
    </li>
  );
}

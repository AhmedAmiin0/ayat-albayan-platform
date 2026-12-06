import { leadStatusStyle } from '@ab/money';
import { Avatar, StatusChip, t, cn } from '@ab/web-kit';
import { ReclassifyConfirm } from '@/features/sales/leads/list/ReclassifyConfirm';
import { LeadAssignSelect } from '@/features/sales/leads/list/LeadAssignSelect';
import { leadGridClass } from './lead-grid';
import { LeadRowActions } from './LeadRowActions';
import { LeadRowName } from './LeadRowName';
import { useLeadListItem } from './use-lead-list-item';
import type { LeadListItemProps } from './LeadListItem.types';

export function LeadListItem(props: LeadListItemProps) {
  const { lead, confirming, busy, onAsk, onMove } = props;
  const row = useLeadListItem(props);

  return (
    <li
      className={cn(
        'grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 border-b border-rule px-2.5 py-3 transition-colors duration-[120ms]',
        leadGridClass,
        confirming ? 'bg-gold-wash/50' : 'hover:bg-sunk/75',
      )}
    >
      <Avatar name={lead.name ?? ''} id={lead.phone_e164} size="md" decorative className="row-span-2 sm:row-span-1" />
      <LeadRowName name={lead.name} row={row} />
      <div className="col-start-2 row-start-2 sm:col-start-3 sm:row-start-1">
        <StatusChip {...leadStatusStyle[lead.status]} label={t.enums.leadStatus[lead.status]} />
      </div>
      <div className="col-start-2 row-start-3 sm:col-start-4 sm:row-start-1">
        <LeadAssignSelect lead={lead} />
      </div>
      <LeadRowActions lead={lead} row={row} confirming={confirming} onAsk={onAsk} />
      {confirming && <ReclassifyConfirm busy={busy} onMove={onMove} onKeep={row.keep} />}
    </li>
  );
}

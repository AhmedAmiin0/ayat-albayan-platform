import { Button, Dialog, Icon, t } from '@ab/web-kit';
import {
  contractFacts,
  stateText,
} from '@/features/people/staff/records/ContractCard/contract-text';
import { dayText } from '@/features/people/staff/records/day-text';
import { FactList } from '@/features/people/staff/records/FactList';
import { StatePill } from '@/features/people/staff/records/StatePill';
import type { PastContractsProps } from './PastContracts.types';

const C = t.hr.file.contract;

/** The contracts that are over; each can still be corrected, as when its last day was mistyped. */
export function PastContracts({ contracts, onEdit, onClose }: PastContractsProps) {
  return (
    <Dialog title={C.pastTitle} onClose={onClose}>
      <ul className="grid gap-4">
        {contracts.map((contract) => (
          <li key={contract.id} className="rounded-md bg-sunk px-4 pt-3 pb-1">
            <StatePill state={contract.state} text={stateText(contract)} />
            <FactList facts={contractFacts(contract)} />
            {onEdit && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={`${C.edit}: ${dayText(contract.from_day)}`}
                onClick={() => onEdit(contract)}
              >
                <Icon name="pencil" />
                {C.edit}
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

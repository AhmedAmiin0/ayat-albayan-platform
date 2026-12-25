import { Dialog, t } from '@ab/web-kit';
import {
  contractFacts,
  stateText,
} from '@/features/people/staff/records/ContractCard/contract-text';
import { FactList } from '@/features/people/staff/records/FactList';
import { StatePill } from '@/features/people/staff/records/StatePill';
import type { PastContractsProps } from './PastContracts.types';

/** The contracts that are over, to read only. */
export function PastContracts({ contracts, onClose }: PastContractsProps) {
  return (
    <Dialog title={t.hr.file.contract.pastTitle} onClose={onClose}>
      <ul className="grid gap-4">
        {contracts.map((contract) => (
          <li key={contract.id} className="rounded-md bg-sunk px-4 pt-3 pb-1">
            <StatePill state={contract.state} text={stateText(contract)} />
            <FactList facts={contractFacts(contract)} />
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

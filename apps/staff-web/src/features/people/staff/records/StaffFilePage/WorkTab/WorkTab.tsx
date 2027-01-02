import { ContractCard } from '@/features/people/staff/records/ContractCard';
import { PapersCard } from '@/features/people/staff/records/PapersCard';
import { useWorkTab } from './use-work-tab';
import type { WorkTabProps } from './WorkTab.types';

/** The papers beside the contract; each only for who may see it. */
export function WorkTab({ person }: WorkTabProps) {
  const { hasPapers } = useWorkTab();
  return (
    <div className="grid items-start gap-5 lg:grid-cols-3">
      {hasPapers && (
        <div className="min-w-0 lg:col-span-2">
          <PapersCard person={person} />
        </div>
      )}
      {person.contracts && <ContractCard person={person} contracts={person.contracts} />}
    </div>
  );
}

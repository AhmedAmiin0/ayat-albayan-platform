import { Button, cn, Icon, SectionHeader } from '@ab/web-kit';
import {
  contractFacts,
  stateText,
} from '@/features/people/staff/records/ContractCard/contract-text';
import { FactList } from '@/features/people/staff/records/FactList';
import { StatePill } from '@/features/people/staff/records/StatePill';
import { WORDS } from './contract-block.helpers';
import type { ContractBlockProps } from './ContractBlock.types';

/** One contract: where it stands, then its lines. */
export function ContractBlock({ contract, place, onEdit }: ContractBlockProps) {
  const { title, level, edit, look } = WORDS[place];
  return (
    <div className={cn('grid gap-1', look)}>
      <SectionHeader
        title={title}
        level={level}
        action={<StatePill state={contract.state} text={stateText(contract)} />}
      />
      <FactList facts={contractFacts(contract)} />
      {onEdit && (
        <Button
          variant="ghost"
          size="sm"
          className="justify-self-start"
          onClick={() => onEdit(contract)}
        >
          <Icon name="pencil" />
          {edit}
        </Button>
      )}
    </div>
  );
}

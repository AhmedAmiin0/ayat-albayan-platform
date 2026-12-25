import { Button, Card, SectionHeader, t } from '@ab/web-kit';
import { ContractBlock } from './ContractBlock';
import type { ContractCardProps } from './ContractCard.types';
import { ContractDialog } from './ContractDialog';
import { PastContracts } from './PastContracts';
import { useContractCard } from './use-contract-card';

/** The contract that runs, the one after it, and the way to the ones before (docs/81 §6). */
export function ContractCard(props: ContractCardProps) {
  const { form, card, ...v } = useContractCard(props);
  return (
    <Card asChild className="grid gap-4 p-5">
      <section ref={card} tabIndex={-1} aria-label={t.hr.file.tabs.contract}>
        {v.blocks.length === 0 && (
          <div>
            <SectionHeader title={t.hr.file.tabs.contract} />
            <p className="text-sm text-ink-2">{v.emptyText}</p>
          </div>
        )}
        {v.blocks.map(({ contract, place }) => (
          <ContractBlock key={contract.id} contract={contract} place={place} onEdit={v.onEdit} />
        ))}
        <div className="flex flex-wrap items-center gap-2 empty:hidden">
          {v.onNext && (
            <Button variant="secondary" onClick={v.onNext}>
              {v.nextLabel}
            </Button>
          )}
          {v.past.length > 0 && (
            <Button variant="ghost" onClick={v.openPast}>
              {v.pastLabel}
            </Button>
          )}
        </div>
        {form && <ContractDialog staffId={props.person.id} form={form} onClose={v.closeForm} />}
        {v.readsPast && (
          <PastContracts contracts={v.past} onEdit={v.onEdit} onClose={v.closePast} />
        )}
      </section>
    </Card>
  );
}

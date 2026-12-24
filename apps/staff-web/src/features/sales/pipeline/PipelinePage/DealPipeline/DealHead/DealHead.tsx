import { Button, Cartouche, PageHead, t } from '@ab/web-kit';
import { OwnerFilter } from '@/features/sales/pipeline/OwnerFilter';
import { PipelinePicker } from '@/features/sales/pipeline/PipelinePicker';
import type { DealHeadProps } from './DealHead.types';

/**
 * One title row: the title and the note that a deal's stage is not the lead's; then the
 * pipeline picker, the owner filter and "new deal", the page's one filled button.
 */
export function DealHead({ board, onOwner, onPipeline, onNew }: DealHeadProps) {
  return (
    <PageHead>
      <div className="grid min-w-0 gap-1">
        <Cartouche>{t.crm.pipeline.title}</Cartouche>
        <p className="text-sm text-ink-3">{t.crm.pipeline.customNote}</p>
      </div>
      {board !== undefined && (
        <div className="ms-auto flex min-w-0 max-w-full flex-wrap items-center gap-2">
          <PipelinePicker
            pipelines={board.pipelines}
            value={board.pipeline.id}
            onChange={onPipeline}
          />
          {board.owners_shown && (
            <OwnerFilter owner={board.owner} owners={board.owners} onChange={onOwner} />
          )}
          {board.can_move && <Button onClick={onNew}>{t.crm.pipeline.deals.new}</Button>}
        </div>
      )}
    </PageHead>
  );
}

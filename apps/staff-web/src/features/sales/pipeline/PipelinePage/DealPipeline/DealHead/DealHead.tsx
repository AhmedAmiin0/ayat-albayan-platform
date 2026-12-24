import { Button, Cartouche, PageHead, t } from '@ab/web-kit';
import { OwnerFilter } from '@/features/sales/pipeline/OwnerFilter';
import { PipelinePicker } from '@/features/sales/pipeline/PipelinePicker';
import type { DealHeadProps } from './DealHead.types';

/**
 * The title and the note that a deal's stage is not the lead's, then one control row: the
 * pipeline picker, the owner filter and "new deal", the page's one filled button.
 */
export function DealHead({ board, pipelines, onOwner, onPipeline, onNew }: DealHeadProps) {
  return (
    <PageHead>
      <div className="grid min-w-0 gap-1">
        <Cartouche>{t.crm.pipeline.title}</Cartouche>
        <p className="text-sm text-ink-3">{t.crm.pipeline.customNote}</p>
      </div>
      {board !== undefined && (
        <div className="ms-auto flex w-full min-w-0 items-center gap-2 sm:w-auto">
          <div className="min-w-0 flex-1 sm:flex-none">
            <PipelinePicker options={pipelines} value={board.pipeline.id} onChange={onPipeline} />
          </div>
          {board.owners_shown && (
            <div className="min-w-0 flex-1 sm:flex-none">
              <OwnerFilter owner={board.owner} owners={board.owners} onChange={onOwner} />
            </div>
          )}
          {board.can_move && (
            <Button className="shrink-0" onClick={onNew}>
              {t.crm.pipeline.deals.new}
            </Button>
          )}
        </div>
      )}
    </PageHead>
  );
}

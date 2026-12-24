import { Button, Cartouche, PageHead, t } from '@ab/web-kit';
import { OwnerFilter } from '@/features/sales/pipeline/OwnerFilter';
import { PipelinePicker } from '@/features/sales/pipeline/PipelinePicker';
import { PipelineHelp } from '@/features/sales/pipeline/PipelinePage/PipelineHelp';
import type { DealHeadProps } from './DealHead.types';

/**
 * One title row: the title, the view tabs, the pipeline picker, the owner filter, the More menu
 * with the custom note and "new deal", the page's one filled button. Under 768 px the title is
 * spoken only; the picker and "new deal" share one row, the owner filter joins the chip row.
 */
export function DealHead(props: DealHeadProps) {
  const { board, narrow } = props;
  return (
    <PageHead className="mb-3 max-md:mb-0">
      <Cartouche className="max-md:sr-only">{t.crm.pipeline.title}</Cartouche>
      {board !== undefined && (
        <div className="ms-auto flex w-full min-w-0 items-center gap-x-4 gap-y-2 md:w-auto md:flex-wrap">
          {!narrow && props.views}
          <div className="min-w-0 flex-1 md:flex-none">
            <PipelinePicker
              options={props.pipelines}
              value={board.pipeline.id}
              onChange={props.onPipeline}
            />
          </div>
          {!narrow && board.owners_shown && (
            <OwnerFilter owner={board.owner} owners={board.owners} onChange={props.onOwner} />
          )}
          {!narrow && <PipelineHelp canMove={board.can_move} custom />}
          {board.can_move && (
            <Button className="shrink-0" onClick={props.onNew}>
              {t.crm.pipeline.deals.new}
            </Button>
          )}
        </div>
      )}
    </PageHead>
  );
}

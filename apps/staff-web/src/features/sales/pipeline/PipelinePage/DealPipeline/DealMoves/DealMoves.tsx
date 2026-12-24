import { t, Toast } from '@ab/web-kit';
import { DealDialog } from '@/features/sales/pipeline/DealDialog';
import { dealTitle, fill, isolated } from '@/features/sales/pipeline/api';
import { MoveDialog } from '@/features/sales/pipeline/PipelinePage/MoveDialog';
import { dealRows } from '@/features/sales/pipeline/PipelinePage/DealPipeline/deal-pipeline.helpers';
import type { DealMovesProps } from './DealMoves.types';

/** What the deal page opens over itself: the move dialog, the deal dialog, the toast. */
export function DealMoves({
  m,
  board,
  adding,
  onAdded,
  onAddFailed,
  onCloseAdding,
  toastAction,
}: DealMovesProps) {
  return (
    <>
      {m.moving !== null && (
        <MoveDialog
          title={fill(t.crm.pipeline.deals.moveTitle, { title: isolated(dealTitle(m.moving)) })}
          locked={null}
          confirm={null}
          rows={dealRows(board, m.moving)}
          pending={m.pending}
          error={m.error}
          onPick={m.moveTo}
          onClose={m.close}
        />
      )}
      {adding !== null && board !== undefined && (
        <DealDialog
          pipelineId={board.pipeline.id}
          stages={board.stages}
          stage={adding.stage}
          onSaved={(title) => onAdded(adding.n, title)}
          onFailed={(text) => onAddFailed(adding.n, text)}
          onClose={onCloseAdding}
        />
      )}
      {m.toast !== null && (
        <Toast
          message={m.toast.message}
          tone={m.toast.tone}
          onDismiss={m.dismissToast}
          action={toastAction}
        />
      )}
    </>
  );
}

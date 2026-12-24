import { Toast } from '@ab/web-kit';
import { SalesRegisterDialog } from '@/features/messaging/inbox';
import { LeadMoveDialog } from '@/features/sales/pipeline/PipelinePage/LeadMoveDialog';
import type { PipelineMovesProps } from './PipelineMoves.types';

/** What a move opens over the page: the move dialog, the sales register dialog, the toast. */
export function PipelineMoves({ m, base, now, register, toastAction }: PipelineMovesProps) {
  return (
    <>
      {m.moving !== null && (
        <LeadMoveDialog
          key={`${m.moving.card.lead_id}:${m.moving.focusStage ?? ''}`}
          card={m.moving.card}
          base={base}
          now={now}
          focusStage={m.moving.focusStage}
          pending={m.pendingId !== null}
          error={m.error}
          onMove={m.moveTo}
          onAction={m.act}
          onClose={m.close}
        />
      )}
      {register !== null && <SalesRegisterDialog thread={register} onClose={m.closeRegister} />}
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

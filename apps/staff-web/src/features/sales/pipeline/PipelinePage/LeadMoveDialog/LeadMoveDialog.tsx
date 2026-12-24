import { MoveDialog } from '@/features/sales/pipeline/PipelinePage/MoveDialog';
import type { LeadMoveDialogProps } from './LeadMoveDialog.types';
import { useLeadMoveDialog } from './use-lead-move-dialog';

/** The move dialog over the 8 lead statuses, with the server's answer for each. */
export function LeadMoveDialog(props: LeadMoveDialogProps) {
  const v = useLeadMoveDialog(props);
  return <MoveDialog {...v} />;
}

import type { OrderTarget } from '@/features/sales/pipeline/StagesPage/StagesPage.types';

export interface ArchiveDialogProps {
  target: OrderTarget;
  busy: boolean;
  /** The refusal in words (stage_not_empty, pipeline_not_empty, pipeline_in_use). */
  error: string | null;
  onConfirm: (target: OrderTarget) => void;
  onClose: () => void;
}

import type { PipelineRef } from '@ab/shared';

export interface DealDialogProps {
  pipelineId: string;
  stages: readonly PipelineRef[];
  /** "add" opens on its own stage; "new deal" on none (the first). */
  stage: string | null;
  onSaved: (title: string) => void;
  /** A refused save, in words: the parent says it when this dialog was closed meanwhile. */
  onFailed: (text: string) => void;
  onClose: () => void;
}

/** The dialog's values; the pipeline joins them in the body. */
export interface DealFormValues {
  contact_id: string;
  title: string;
  stage_id: string;
}

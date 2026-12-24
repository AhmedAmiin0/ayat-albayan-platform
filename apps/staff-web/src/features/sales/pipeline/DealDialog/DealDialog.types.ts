export interface DealStageChoice {
  id: string;
  name: string;
}

export interface DealDialogProps {
  pipelineId: string;
  stages: readonly DealStageChoice[];
  /** "add" opens on its own stage; "new deal" on none (the first). */
  stage: string | null;
  onSaved: (title: string) => void;
  onClose: () => void;
}

/** The dialog's values; the pipeline joins them in the body. */
export interface DealFormValues {
  contact_id: string;
  title: string;
  stage_id: string;
}

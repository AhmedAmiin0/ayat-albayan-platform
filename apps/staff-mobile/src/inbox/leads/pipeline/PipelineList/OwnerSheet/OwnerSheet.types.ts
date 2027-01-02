import type { PipelineOwner, PipelinePerson } from '@ab/shared';

export interface OwnerSheetProps {
  open: boolean;
  owner: PipelineOwner;
  /** The owner choices of GET /crm/pipeline, the viewer first. */
  people: readonly PipelinePerson[];
  onPick: (owner: PipelineOwner) => void;
  onClose: () => void;
}

import type { FilterPill } from '@ab/mobile-kit';
import type { PipelineOwner, PipelinePerson } from '@ab/shared';

/** The pipeline choice of custom pipelines, above the owner filter in the same sheet. */
export interface PipelineChoice {
  items: FilterPill<string>[];
  value: string;
  onPick: (pipeline: string) => void;
}

export interface OwnerSheetProps {
  open: boolean;
  owner: PipelineOwner;
  /** The owner choices of GET /crm/pipeline, the viewer first. */
  people: readonly PipelinePerson[];
  onPick: (owner: PipelineOwner) => void;
  onClose: () => void;
  /** Custom pipelines: the pipeline picker first; the owner filter only while owners show. */
  pipelines?: PipelineChoice | null;
  /** False while nobody can assign (then only the pipeline picker shows). */
  owners?: boolean;
}

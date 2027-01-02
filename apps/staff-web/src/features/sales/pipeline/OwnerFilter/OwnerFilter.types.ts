import type { PipelineOwner, PipelinePerson } from '@ab/shared';

export interface OwnerFilterProps {
  owner: PipelineOwner;
  owners: readonly PipelinePerson[];
  onChange: (owner: PipelineOwner) => void;
}

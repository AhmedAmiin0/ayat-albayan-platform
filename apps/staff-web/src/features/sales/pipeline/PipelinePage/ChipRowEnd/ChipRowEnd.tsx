import { OwnerFilter } from '@/features/sales/pipeline/OwnerFilter';
import { PipelineHelp } from '@/features/sales/pipeline/PipelinePage/PipelineHelp';
import type { ChipRowEndProps } from './ChipRowEnd.types';

/** Under 768 px, after the stage chips: the owner filter (while somebody can assign) and help. */
export function ChipRowEnd({ board, custom = false, onOwner }: ChipRowEndProps) {
  return (
    <>
      {board?.owners_shown === true && (
        <OwnerFilter owner={board.owner} owners={board.owners} onChange={onOwner} />
      )}
      <PipelineHelp canMove={board?.can_move === true} custom={custom} />
    </>
  );
}

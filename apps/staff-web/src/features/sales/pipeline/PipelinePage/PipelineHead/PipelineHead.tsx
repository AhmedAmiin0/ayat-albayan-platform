import { Cartouche, PageHead, t } from '@ab/web-kit';
import { OwnerFilter } from '@/features/sales/pipeline/OwnerFilter';
import { PipelineHelp } from '@/features/sales/pipeline/PipelinePage/PipelineHelp';
import type { PipelineHeadProps } from './PipelineHead.types';

/**
 * One title row: the title, then the view tabs, the owner filter (while somebody can assign) and
 * the More menu with the subtitle and the note. Under 768 px the app bar already names the page, so
 * the title is spoken only and the controls move to the chip row.
 */
export function PipelineHead({ board, narrow, views, settingsNote, onOwner }: PipelineHeadProps) {
  return (
    <PageHead className="mb-3 max-md:mb-0">
      <Cartouche className="max-md:sr-only">{t.crm.pipeline.title}</Cartouche>
      {!narrow && (
        <div className="ms-auto flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          {views}
          {board?.owners_shown === true && (
            <OwnerFilter owner={board.owner} owners={board.owners} onChange={onOwner} />
          )}
          <PipelineHelp canMove={board?.can_move === true} settingsNote={settingsNote} />
        </div>
      )}
    </PageHead>
  );
}

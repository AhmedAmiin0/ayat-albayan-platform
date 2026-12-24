import { Cartouche, PageHead, t } from '@ab/web-kit';
import { OwnerFilter } from '@/features/sales/pipeline/OwnerFilter';
import type { PipelineHeadProps } from './PipelineHead.types';

/**
 * The title; the subtitle only for a viewer who may move; the note that the stages are the lead
 * statuses, and with settings.write where to change that; the owner filter while somebody can
 * assign (inbox or contacts on).
 */
export function PipelineHead({ board, settingsNote, onOwner }: PipelineHeadProps) {
  return (
    <PageHead>
      <div className="grid min-w-0 gap-1">
        <Cartouche>{t.crm.pipeline.title}</Cartouche>
        {board?.can_move === true && (
          <p className="text-sm text-ink-2">{t.crm.pipeline.subtitle}</p>
        )}
        <p className="text-sm text-ink-3">{t.crm.pipeline.note}</p>
        {settingsNote && <p className="text-sm text-ink-3">{t.crm.pipeline.settingsNote}</p>}
      </div>
      {board?.owners_shown === true && (
        <div className="ms-auto min-w-0 max-w-full">
          <OwnerFilter owner={board.owner} owners={board.owners} onChange={onOwner} />
        </div>
      )}
    </PageHead>
  );
}

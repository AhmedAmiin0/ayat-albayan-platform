import { MoreMenu, t } from '@ab/web-kit';
import type { PipelineHelpProps } from './PipelineHelp.types';

/**
 * The subtitle (for a viewer who may move) and the note behind the More menu, so the cards keep the
 * page; the kit menu opens by click, touch or Enter and closes on Esc.
 */
export function PipelineHelp({ canMove }: PipelineHelpProps) {
  return (
    <MoreMenu>
      <div className="grid max-w-sm gap-1.5 p-1.5 text-sm">
        {canMove && <p className="text-ink-2">{t.crm.pipeline.subtitle}</p>}
        <p className="text-ink-3">{t.crm.pipeline.note}</p>
      </div>
    </MoreMenu>
  );
}

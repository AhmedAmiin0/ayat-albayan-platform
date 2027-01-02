import { MoreMenu, t } from '@ab/web-kit';
import type { PipelineHelpProps } from './PipelineHelp.types';

/**
 * The subtitle (for a viewer who may move) and the note behind the More menu, so the cards keep the
 * page; the kit menu opens by click, touch or Enter and closes on Esc. On custom pipelines the
 * note says a deal's move leaves the lead's status alone.
 */
export function PipelineHelp({ canMove, custom = false, settingsNote = false }: PipelineHelpProps) {
  return (
    <MoreMenu>
      <div className="grid max-w-sm gap-1.5 p-1.5 text-sm">
        {custom ? (
          <p className="text-ink-3">{t.crm.pipeline.customNote}</p>
        ) : (
          <>
            {canMove && <p className="text-ink-2">{t.crm.pipeline.subtitle}</p>}
            <p className="text-ink-3">{t.crm.pipeline.note}</p>
            {settingsNote && <p className="text-ink-3">{t.crm.pipeline.settingsNote}</p>}
          </>
        )}
      </div>
    </MoreMenu>
  );
}

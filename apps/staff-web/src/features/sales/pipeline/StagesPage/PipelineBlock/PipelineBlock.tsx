import { Button, t } from '@ab/web-kit';
import { OrderRow } from '@/features/sales/pipeline/StagesPage/OrderRow';
import { dealsOf } from '@/features/sales/pipeline/StagesPage/stages-page.helpers';
import type { PipelineBlockProps } from './PipelineBlock.types';

/** One pipeline: its own row, then its stages in order and "new stage". */
export function PipelineBlock({ pipeline, first, last, actions }: PipelineBlockProps) {
  const stages = pipeline.stages;
  return (
    <li className="grid gap-3 rounded-md border border-rule bg-card p-3">
      <OrderRow
        target={{ route: 'update', id: pipeline.id, name: pipeline.name }}
        level={2}
        detail={null}
        first={first}
        last={last}
        actions={actions}
      />
      {stages.length === 0 && (
        <p className="text-sm text-ink-3">{t.crm.pipeline.stagesPage.noStages}</p>
      )}
      <ul aria-label={pipeline.name} className="grid gap-2 border-s-2 border-rule ps-3">
        {stages.map((stage, i) => (
          <li key={stage.id}>
            <OrderRow
              target={{ route: 'updateStage', id: stage.id, name: stage.name }}
              level={3}
              detail={dealsOf(stage.open_deals)}
              first={i === 0}
              last={i === stages.length - 1}
              actions={actions}
            />
          </li>
        ))}
      </ul>
      <div>
        <Button variant="secondary" size="sm" onClick={() => actions.onNewStage(pipeline.id)}>
          {t.crm.pipeline.stagesPage.newStage}
        </Button>
      </div>
    </li>
  );
}

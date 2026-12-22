import { FormAlert, QueryState, Tabs, t } from '@ab/web-kit';
import { PipelineBody } from './PipelineBody';
import { PipelineHead } from './PipelineHead';
import { PipelineMoves } from './PipelineMoves';
import type { PipelinePageProps } from './PipelinePage.types';
import { StageList } from './StageList';
import { usePipelinePage } from './use-pipeline-page';

/**
 * The sales pipeline (docs/77-crm-pipeline-plan Task 6): the lead statuses as a board and a list,
 * one list per tab and one scroll area (docs/66 §1); under 768 px only the list.
 */
export function PipelinePage(props: PipelinePageProps) {
  const v = usePipelinePage(props);
  if (!v.readable) return <FormAlert>{t.common.notFound}</FormAlert>;
  return (
    <>
      <PipelineHead board={v.board.data} onOwner={v.setOwner} />
      {!v.narrow && (
        <Tabs
          label={t.crm.pipeline.title}
          idPrefix={v.tabsId}
          tabs={v.tabs}
          value={v.tab}
          onChange={v.setTab}
        />
      )}
      <QueryState query={v.board} rows={6} errorText={t.crm.pipeline.states.failed}>
        {() => (
          <PipelineBody
            {...v.body}
            list={
              <StageList
                stage={v.stage}
                counts={v.counts}
                page={v.page}
                ctx={v.ctx}
                hasPrev={v.hasPrev}
                onStage={v.setStage}
                onPrev={v.prev}
                onNext={v.next}
              />
            }
          />
        )}
      </QueryState>
      <PipelineMoves
        m={v.m}
        base={props.base}
        now={v.ctx.now}
        register={v.register}
        toastAction={v.toastAction}
      />
    </>
  );
}

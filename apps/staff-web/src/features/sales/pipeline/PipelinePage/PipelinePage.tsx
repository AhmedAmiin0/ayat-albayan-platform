import { FormAlert, QueryState, Toast, t } from '@ab/web-kit';
import { ChipRowEnd } from './ChipRowEnd';
import { DealPipeline } from './DealPipeline';
import { PipelineBody } from './PipelineBody';
import { PipelineHead } from './PipelineHead';
import { PipelineMoves } from './PipelineMoves';
import type { PipelinePageProps } from './PipelinePage.types';
import { usePipelinePage } from './use-pipeline-page';
import { ViewTabs } from './ViewTabs';

/**
 * The sales pipeline (docs/77-crm-pipeline-plan Tasks 6 and 10): the lead statuses, or the deals
 * of a custom pipeline, as a board and a list, one list per tab and one scroll area (docs/66 §1);
 * under 768 px only the list. The stage source decides which.
 */
export function PipelinePage(props: PipelinePageProps) {
  const v = usePipelinePage(props);
  if (!v.readable) return <FormAlert>{t.common.notFound}</FormAlert>;
  return (
    <>
      {v.custom ? (
        <DealPipeline {...props} onSourceChanged={v.source.changed} />
      ) : (
        <>
          <PipelineHead
            board={v.board.data}
            narrow={v.narrow}
            settingsNote={v.settingsNote}
            onOwner={v.setOwner}
            views={<ViewTabs idPrefix={v.tabsId} tabs={v.tabs} value={v.tab} onChange={v.setTab} />}
          />
          <QueryState query={v.board} rows={6} errorText={t.crm.pipeline.states.failed}>
            {() => (
              <PipelineBody
                {...v.body}
                list={{
                  ...v.list,
                  end: v.narrow ? <ChipRowEnd board={v.board.data} onOwner={v.setOwner} /> : null,
                }}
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
      )}
      {v.source.notice !== null && (
        <Toast message={v.source.notice} tone="error" onDismiss={v.source.dismiss} />
      )}
    </>
  );
}

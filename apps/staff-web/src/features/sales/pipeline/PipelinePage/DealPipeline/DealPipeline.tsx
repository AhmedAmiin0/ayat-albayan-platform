import { QueryState } from '@ab/web-kit';
import { ChipRowEnd } from '@/features/sales/pipeline/PipelinePage/ChipRowEnd';
import { PipelineBody } from '@/features/sales/pipeline/PipelinePage/PipelineBody';
import { ViewTabs } from '@/features/sales/pipeline/PipelinePage/ViewTabs';
import { DealHead } from './DealHead';
import { DealMoves } from './DealMoves';
import type { DealPipelineProps } from './DealPipeline.types';
import { useDealPipeline } from './use-deal-pipeline';

/** The deals of one custom pipeline on the same board and list as the leads. */
export function DealPipeline(props: DealPipelineProps) {
  const v = useDealPipeline(props);
  return (
    <>
      <DealHead
        {...v.head}
        narrow={v.narrow}
        views={<ViewTabs idPrefix={v.tabsId} tabs={v.tabs} value={v.tab} onChange={v.setTab} />}
      />
      <QueryState query={v.board} rows={6} errorText={v.errorText}>
        {() => (
          <PipelineBody
            {...v.body}
            list={{
              ...v.list,
              end: v.narrow ? <ChipRowEnd board={v.data} custom onOwner={v.head.onOwner} /> : null,
            }}
          />
        )}
      </QueryState>
      <DealMoves
        m={v.m}
        board={v.data}
        adding={v.adding}
        onAdded={v.added}
        onAddFailed={v.addFailed}
        onCloseAdding={v.closeAdding}
        toastAction={v.toastAction}
      />
    </>
  );
}

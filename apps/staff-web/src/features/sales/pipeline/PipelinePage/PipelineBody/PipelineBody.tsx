import { Button, EmptyState, TabPanel, t } from '@ab/web-kit';
import { StageBoard } from '@/features/sales/pipeline/PipelinePage/StageBoard';
import type { PipelineBodyProps } from './PipelineBody.types';

/**
 * Under the tabs: the empty mine board with show all; under 768 px the list alone (its tab
 * is not on screen); else ONE tab panel holding the board or the list (one fill list).
 */
export function PipelineBody(props: PipelineBodyProps) {
  if (props.emptyMine)
    return (
      <EmptyState
        title={t.crm.pipeline.states.emptyMine}
        action={<Button onClick={props.onShowAllOwners}>{t.crm.pipeline.states.showAll}</Button>}
      />
    );
  if (props.narrow) return <>{props.list}</>;
  return (
    <TabPanel idPrefix={props.tabsId} value={props.tab}>
      {props.tab === 'board' && (
        <StageBoard
          columns={props.columns}
          ctx={props.ctx}
          onDrop={props.onDrop}
          onShowAll={props.onShowStage}
        />
      )}
      {props.tab === 'list' && props.list}
    </TabPanel>
  );
}

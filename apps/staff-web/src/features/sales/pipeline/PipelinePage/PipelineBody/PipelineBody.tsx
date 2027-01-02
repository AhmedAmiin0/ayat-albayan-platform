import { Button, EmptyState, TabPanel, t } from '@ab/web-kit';
import { StageBoard } from '@/features/sales/pipeline/PipelinePage/StageBoard';
import { StageList } from '@/features/sales/pipeline/PipelinePage/StageList';
import type { PipelineBodyProps } from './PipelineBody.types';

/**
 * Under the tabs: the empty mine board with show all; under 768 px the list alone (its tab
 * is not on screen); else ONE tab panel holding the board or the list (one fill list).
 */
export function PipelineBody<C>(props: PipelineBodyProps<C>) {
  if (props.emptyMine)
    return (
      <EmptyState
        title={t.crm.pipeline.states.emptyMine}
        action={<Button onClick={props.onShowAllOwners}>{t.crm.pipeline.states.showAll}</Button>}
      />
    );
  return props.narrow ? (
    <StageList {...props.list} />
  ) : (
    <TabPanel idPrefix={props.tabsId} value={props.tab}>
      {props.tab === 'board' && (
        <StageBoard
          columns={props.columns}
          kind={props.kind}
          onDrop={props.onDrop}
          onShowAll={props.onShowStage}
          onAdd={props.onAdd}
        />
      )}
      {props.tab === 'list' && <StageList {...props.list} />}
    </TabPanel>
  );
}

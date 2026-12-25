import { View } from 'react-native';
import { Notice, ScreenHeader, space, t } from '@ab/mobile-kit';
import { MoveSheet } from './MoveSheet';
import { OwnerSheet } from './OwnerSheet';
import { PipelineBody } from './PipelineBody';
import type { PipelineListProps } from './PipelineList.types';
import { StageRowBar } from './StageRowBar';
import { usePipelineList } from './use-pipeline-list';

/** The sales pipeline view (PipelinePhone board): stage chips and owner, then one list of cards. */
export function PipelineList({ switcher }: PipelineListProps) {
  const v = usePipelineList();
  return (
    <View style={{ flex: 1, gap: space[2] }}>
      <ScreenHeader
        title={t.crm.pipeline.title}
        size="h2"
        connecting
        subtitle={v.subtitle}
        titleRef={v.titleRef}
      />
      {switcher}
      <StageRowBar
        pills={v.pills}
        stage={v.reads.stage}
        onStage={v.pickStage}
        ownerLabel={v.ownerLabel}
        onOwner={v.openOwners}
      />
      <PipelineBody v={v} />
      {v.move.notice ? <Notice message={v.move.notice} /> : null}
      <OwnerSheet
        open={v.owners}
        owner={v.reads.owner}
        people={v.people}
        onPick={v.pickOwner}
        onClose={v.closeOwners}
      />
      <MoveSheet
        card={v.move.moving?.card ?? null}
        confirm={v.move.moving?.confirm ?? null}
        busy={v.move.busyId !== null}
        clock={v.clock}
        returnFocus={v.returnFocus}
        onPick={v.move.pick}
        onConfirm={v.move.confirm}
        onBack={v.move.back}
        onClose={v.move.close}
      />
    </View>
  );
}

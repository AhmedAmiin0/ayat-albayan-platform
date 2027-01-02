import { View } from 'react-native';
import { Notice, ScreenHeader, space, t } from '@ab/mobile-kit';
import { PillButton } from '@/core/ui/primitives/PillButton';
import { MoveSheet } from '@/inbox/leads/pipeline/PipelineList/MoveSheet';
import { OwnerSheet } from '@/inbox/leads/pipeline/PipelineList/OwnerSheet';
import { StageRowBar } from '@/inbox/leads/pipeline/PipelineList/StageRowBar';
import { DealBody } from './DealBody';
import type { DealListProps } from './DealList.types';
import { DealSheet } from './DealSheet';
import { DealStages } from './DealStages';
import { useDealList } from './use-deal-list';

/**
 * A custom pipeline's deals: under the header one row of stage pills and the pipeline button
 * (its sheet also filters by owner), then one list. «New deal» sits in the header.
 */
export function DealList(props: DealListProps) {
  const v = useDealList(props);
  return (
    <View style={{ flex: 1, gap: space[2] }}>
      <ScreenHeader
        title={t.crm.pipeline.title}
        size="h2"
        connecting
        subtitle={v.subtitle}
        titleRef={v.focus.titleRef}
        trailing={
          v.canCreate ? (
            <PillButton label={t.crm.pipeline.deals.new} onPress={v.openCreate} />
          ) : undefined
        }
      />
      {props.switcher}
      {v.body === 'list' ? (
        <StageRowBar
          pills={v.pills}
          stage={v.shownStage}
          onStage={v.pickStage}
          ownerLabel={v.pipelineLabel}
          onOwner={v.openOwners}
        />
      ) : null}
      <DealBody v={v} />
      {v.move.notice ? <Notice message={v.move.notice} /> : null}
      <OwnerSheet {...v.owners} open={v.ownersOpen} onPick={v.pickOwner} onClose={v.closeOwners} />
      <MoveSheet title={v.moveTitle} returnFocus={v.focus.returnFocus} onClose={v.move.close}>
        {v.move.moving ? (
          <DealStages current={v.move.moving.stage_id} stages={v.stages} onPick={v.move.pick} />
        ) : null}
      </MoveSheet>
      <DealSheet
        {...v.create}
        open={v.creating}
        onSaved={(title) => v.saved(v.opening, title)}
        onFailed={(error) => v.failed(v.opening, error)}
        onClose={v.closeCreate}
      />
    </View>
  );
}

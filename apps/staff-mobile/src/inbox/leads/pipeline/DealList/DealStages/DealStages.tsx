import { View } from 'react-native';
import { space } from '@ab/mobile-kit';
import { StageRow } from '@/inbox/leads/pipeline/PipelineList/MoveSheet';
import { dealStageRow } from './deal-stages.helpers';
import type { DealStagesProps } from './DealStages.types';

/** The move sheet's rows for a deal: the same stage rows as a lead's, every one free. */
export function DealStages({ current, stages, onPick }: DealStagesProps) {
  return (
    <View style={{ gap: space[2] }}>
      {stages.map((stage) => (
        <StageRow
          key={stage.id}
          row={dealStageRow(stage, current)}
          onPick={() => onPick(stage.id)}
        />
      ))}
    </View>
  );
}

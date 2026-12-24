import { View } from 'react-native';
import { Notice, space } from '@ab/mobile-kit';
import { DealList } from '@/inbox/leads/pipeline/DealList';
import { PipelineList } from '@/inbox/leads/pipeline/PipelineList';
import type { PipelineViewProps } from './PipelineView.types';
import { usePipelineView } from './use-pipeline-view';

/**
 * The pipeline view of the stage source in use: the lead statuses, exactly as before, or the
 * deals of a custom pipeline. Its notice outlives a switch of the source.
 */
export function PipelineView(props: PipelineViewProps) {
  const v = usePipelineView();
  return (
    <View style={{ flex: 1, gap: space[2] }}>
      {v.custom ? (
        <DealList {...props} watch={v.watch} />
      ) : (
        <PipelineList {...props} watch={v.watch} />
      )}
      {v.notice ? <Notice message={v.notice} /> : null}
    </View>
  );
}

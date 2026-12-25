import { View } from 'react-native';
import { ErrorState, LazyList, SkeletonCard, space, t } from '@ab/mobile-kit';
import { PipelineCard } from '@/inbox/leads/pipeline/PipelineList/PipelineCard';
import { EmptyLine } from './EmptyLine';
import type { PipelineBodyProps } from './PipelineBody.types';

/**
 * Before the list: skeleton cards while the first read runs, the error with retry when it failed
 * with nothing saved (LazyList shows neither). Then the one list of the shown stage.
 */
export function PipelineBody({ v }: PipelineBodyProps) {
  const board = v.reads.board;
  if (board.data === undefined)
    return board.isError ? (
      <ErrorState message={t.crm.pipeline.states.failed} onRetry={v.retry} />
    ) : (
      <View style={{ gap: space[2] }}>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </View>
    );
  return (
    <LazyList
      testID="pipeline-list"
      paged={v.reads.paged}
      keyExtractor={(card) => card.lead_id}
      extraData={v.move.busyId}
      renderItem={({ item }) => (
        <PipelineCard
          ref={v.cardRef(item.lead_id)}
          card={item}
          clock={v.clock}
          ownersShown={board.data.owners_shown}
          canMove={board.data.can_move}
          canChat={v.access.inbox && item.phone !== null}
          busy={v.move.busyId === item.lead_id}
          onMove={v.startMove}
          onChat={v.move.chat}
        />
      )}
      ListEmptyComponent={<EmptyLine kind={v.empty} onShowAll={v.showAll} />}
    />
  );
}

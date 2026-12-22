import { View } from 'react-native';
import { Button, EmptyState, ErrorState, LazyList, SkeletonCard, space, t } from '@ab/mobile-kit';
import { PipelineCard } from '@/inbox/leads/pipeline/PipelineList/PipelineCard';
import type { PipelineBodyProps } from './PipelineBody.types';

const P = t.crm.pipeline.states;
const SKELETONS = ['a', 'b', 'c'];

/**
 * Before the list: skeleton cards while the first read runs, the error with retry when it failed
 * with nothing saved (LazyList shows neither). Then the one list of the shown stage.
 */
export function PipelineBody({ v }: PipelineBodyProps) {
  const board = v.reads.board;
  if (board.data === undefined)
    return board.isError ? (
      <ErrorState message={P.failed} onRetry={v.retry} />
    ) : (
      <View style={{ gap: space[2] }}>
        {SKELETONS.map((k) => (
          <SkeletonCard key={k} />
        ))}
      </View>
    );
  const empty = {
    none: null,
    mine: (
      <View style={{ gap: space[2] }}>
        <EmptyState title={P.emptyMine} />
        <Button label={P.showAll} variant="secondary" onPress={v.showAll} />
      </View>
    ),
    stage: <EmptyState title={P.empty} />,
  }[v.empty];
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
      ListEmptyComponent={empty}
    />
  );
}

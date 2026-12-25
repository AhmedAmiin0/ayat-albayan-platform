import { LazyList, t } from '@ab/mobile-kit';
import { DealCard } from '@/inbox/leads/pipeline/DealList/DealCard';
import { EmptyLine } from '@/inbox/leads/pipeline/PipelineList/PipelineBody';
import { inPlace } from './deal-body.states';
import type { DealBodyProps } from './DealBody.types';

/** The words without contacts.read, no usable pipeline, an error, the skeleton; else the list. */
export function DealBody({ v }: DealBodyProps) {
  if (v.body !== 'list') return inPlace[v.body](v.retry);
  return (
    <LazyList
      testID="deal-list"
      paged={v.reads.paged}
      keyExtractor={(card) => card.deal_id}
      extraData={v.move.busyId}
      renderItem={({ item }) => (
        <DealCard
          ref={v.focus.cardRef(item.deal_id)}
          card={item}
          now={v.clock.now}
          ownersShown={v.data?.owners_shown ?? false}
          canMove={v.data?.can_move ?? false}
          busy={v.move.busyId === item.deal_id}
          onMove={v.startMove}
        />
      )}
      ListEmptyComponent={
        <EmptyLine kind={v.empty} onShowAll={v.showAll} stageWords={t.crm.pipeline.deals.empty} />
      }
    />
  );
}

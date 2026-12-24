import { Button, cn, t } from '@ab/web-kit';
import { CardOwner } from '@/features/sales/pipeline/LeadCard';
import type { DealCardProps } from './DealCard.types';
import { DealLines } from './DealLines';
import { dealCardParts } from './deal-card.helpers';

/** One deal: its title and owner, its contact, channel and age, "no owner", move to…. */
export function DealCard(props: DealCardProps) {
  const { view, draggable, onDragStart, onMove } = dealCardParts(props);
  return (
    <article
      id={`pipeline-card-${view.id}`}
      tabIndex={-1}
      aria-label={props.card.title}
      aria-busy={props.pending}
      draggable={draggable}
      onDragStart={onDragStart}
      className={cn(
        'grid min-w-0 gap-1.5 rounded-md border border-rule bg-card p-3',
        props.pending && 'opacity-60',
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        <p className="min-w-0 max-w-full flex-1 font-semibold wrap-anywhere">{props.card.title}</p>
        {props.ownersShown && <CardOwner owner={view.owner} noOwnerLabel={view.ownerLabel} />}
      </div>
      <DealLines view={view} />
      {props.canMove && (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            size="sm"
            aria-label={view.moveLabel}
            disabled={props.pending}
            onClick={(e) => onMove(e.currentTarget)}
          >
            {t.crm.pipeline.card.move}
          </Button>
        </div>
      )}
    </article>
  );
}

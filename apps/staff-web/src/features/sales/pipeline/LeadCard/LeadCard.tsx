import { cn, t } from '@ab/web-kit';
import { CardActions } from './CardActions';
import { CardOwner } from './CardOwner';
import type { LeadCardProps } from './LeadCard.types';
import { useLeadCard } from './use-lead-card';

/** One lead: name, owner, channel and age, its goal or last message, its last line, actions. */
export function LeadCard(props: LeadCardProps) {
  const { view, onDragStart, onMove } = useLeadCard(props);
  return (
    <article
      id={`pipeline-card-${view.id}`}
      tabIndex={-1}
      aria-label={view.name}
      aria-busy={props.pending}
      draggable={props.draggable && !props.pending}
      onDragStart={onDragStart}
      className={cn(
        'grid min-w-0 gap-1.5 rounded-md border border-rule bg-card p-3',
        props.pending && 'opacity-60',
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        <p className="min-w-0 max-w-full flex-1 font-semibold wrap-anywhere">{view.name}</p>
        {props.ownersShown && <CardOwner owner={view.owner} noOwnerLabel={view.ownerLabel} />}
      </div>
      <p className="flex items-center gap-2 text-xs text-ink-3">
        <span className="inline-flex h-6 items-center rounded-full bg-lapis-wash px-2 text-xs text-lapis">
          {view.channel}
        </span>
        <span className="tabular-nums">{view.age}</span>
      </p>
      {view.second !== null && (
        <p className="line-clamp-2 min-w-0 text-sm text-ink-2 wrap-anywhere">{view.second}</p>
      )}
      {view.otherNumber && <p className="text-xs text-ink-2">{t.crm.pipeline.card.otherNumber}</p>}
      {view.last !== null && <p className="text-xs text-ink-3">{view.last}</p>}
      <CardActions
        canMove={props.canMove}
        pending={props.pending}
        moveLabel={view.moveLabel}
        chat={view.chat}
        onMove={onMove}
      />
    </article>
  );
}

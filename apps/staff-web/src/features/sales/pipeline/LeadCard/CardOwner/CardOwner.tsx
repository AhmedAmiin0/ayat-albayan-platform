import { Avatar, cn, t } from '@ab/web-kit';
import type { CardOwnerProps } from './CardOwner.types';

/** The chat owner's initial, spoken owner: {name}; nobody: a ? circle, no owner. */
export function CardOwner({ owner, noOwnerLabel }: CardOwnerProps) {
  if (owner === null)
    return (
      <span
        role="img"
        aria-label={noOwnerLabel}
        className={cn(
          'grid size-7 shrink-0 place-items-center rounded-full',
          'border border-dashed border-rule-strong text-xs text-ink-3',
        )}
      >
        {t.crm.pipeline.owner.unknownMark}
      </span>
    );
  return <Avatar name={owner.name} id={owner.id} size="sm" alt={owner.label} />;
}

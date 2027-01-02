import { Link } from '@tanstack/react-router';
import { Button, t } from '@ab/web-kit';
import type { CardActionsProps } from './CardActions.types';

/** move to… for a viewer who may move, and chat when the number is shown. */
export function CardActions({ canMove, pending, moveLabel, chat, onMove }: CardActionsProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {canMove && (
        <Button
          variant="secondary"
          size="sm"
          aria-label={moveLabel}
          disabled={pending}
          onClick={(e) => onMove(e.currentTarget)}
        >
          {t.crm.pipeline.card.move}
        </Button>
      )}
      {chat !== null && (
        <Button asChild variant="secondary" size="sm">
          <Link {...chat}>{t.crm.pipeline.card.chat}</Link>
        </Button>
      )}
    </div>
  );
}

import { Button, ButtonRow, t } from '@ab/web-kit';
import { ConflictNotice } from '@/features/teaching/schedule/reschedule/ConflictNotice';
import type { MoveActionsProps } from './MoveActions.types';

/** A clash offers another slot or a move over it; otherwise the save, always back. */
export function MoveActions({ conflicts, submit, onBack, ...notice }: MoveActionsProps) {
  return (
    <>
      {conflicts && <ConflictNotice conflicts={conflicts} {...notice} />}
      <ButtonRow>
        {!conflicts && submit}
        <Button type="button" variant="secondary" onClick={onBack}>
          {t.lessons.back}
        </Button>
      </ButtonRow>
    </>
  );
}

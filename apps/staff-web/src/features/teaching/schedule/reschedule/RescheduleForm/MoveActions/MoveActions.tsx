import { Button, ButtonRow, t } from '@ab/web-kit';
import { ConflictNotice } from '@/features/teaching/schedule/reschedule/ConflictNotice';
import type { MoveActionsProps } from './MoveActions.types';

/** A clash offers another slot or a move over it; otherwise the save, always back. */
export function MoveActions({ conflicts, submit, back, ...notice }: MoveActionsProps) {
  return (
    <>
      {conflicts && <ConflictNotice conflicts={conflicts} {...notice} />}
      <ButtonRow>
        {!conflicts && submit}
        <Button type="button" variant="secondary" onClick={back.onBack}>
          {back.backLabel ?? t.lessons.back}
        </Button>
      </ButtonRow>
    </>
  );
}

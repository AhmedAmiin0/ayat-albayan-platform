import { Button, ButtonRow, t } from '@ab/web-kit';
import { ConflictNotice } from '@/features/teaching/schedule/reschedule/ConflictNotice';
import { HeldAlert } from '@/features/teaching/schedule/edit-time/EditTimeForm/HeldAlert';
import type { EditActionsProps } from './EditActions.types';

/** A clash asks how to go on; otherwise a refusal that outlives an edit, then save and back. */
export function EditActions({ conflicts, submit, onBack, ...p }: EditActionsProps) {
  const labels = {
    override: t.lessons.timeEdit.overrideEdit,
    reason: t.lessons.timeEdit.overrideReasonEdit,
  };
  return (
    <>
      {conflicts ? (
        <ConflictNotice
          conflicts={conflicts}
          teacherTz={p.teacherTz}
          busy={p.busy}
          labels={labels}
          initialReason={p.initialReason}
          studentNames={p.studentNames}
          onChangeSlot={p.onChangeSlot}
          onOverride={p.onOverride}
        />
      ) : (
        <HeldAlert lock={p.lock} stale={p.stale} wasLength={p.wasLength} onRestore={p.onRestore} />
      )}
      <ButtonRow className="sticky bottom-0 z-10 -mx-5 -mb-4 border-t border-rule bg-card px-5 py-3">
        {!conflicts && submit}
        <Button type="button" variant="secondary" onClick={onBack}>
          {t.lessons.back}
        </Button>
      </ButtonRow>
    </>
  );
}

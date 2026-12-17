import { Button, Dialog, Field, FormAlert, Input, t } from '@ab/web-kit';
import type { MoveDialogProps } from './MoveDialog.types';
import { MoveFields } from './MoveFields';
import { useMoveDialog } from './use-move-dialog';

/** Her lesson's new day and time (never typed: a date and a 15-minute select), reason optional. */
export function MoveDialog(p: MoveDialogProps) {
  const v = useMoveDialog(p);
  return (
    <Dialog
      title={v.words.rescheduleTitle}
      description={v.current}
      onClose={p.onClose}
      actions={
        <>
          <Button type="button" variant="ghost" onClick={p.onClose}>
            {t.common.cancel}
          </Button>
          <Button type="button" disabled={!v.canSave} onClick={v.submit}>
            {v.pending ? t.common.saving : v.words.submit}
          </Button>
        </>
      }
    >
      <div className="grid gap-3">
        <p className="text-xs text-ink-3">{v.hint}</p>
        <MoveFields value={v.value} set={v.set} times={v.times} floor={v.floor} />
        <Field label={v.words.reason}>
          {(f) => (
            <Input
              {...f}
              maxLength={500}
              value={v.reason}
              onChange={(e) => v.setReason(e.target.value)}
            />
          )}
        </Field>
        {v.error && <FormAlert>{v.error}</FormAlert>}
      </div>
    </Dialog>
  );
}

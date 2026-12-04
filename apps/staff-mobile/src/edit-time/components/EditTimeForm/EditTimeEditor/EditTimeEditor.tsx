import { t, Button, ErrorLine } from '@ab/mobile-kit';
import { lengthOf } from '@/edit-time/lib/edit-time-body';
import { EditTimeConfirm } from '@/edit-time/components/EditTimeConfirm';
import { EditTimeFields } from '@/edit-time/components/EditTimeFields';
import { PayoutLockNotice } from '@/edit-time/components/PayoutLockNotice';
import type { EditTimeEditorProps } from '@/edit-time/components/EditTimeForm/EditTimeForm.types';

export function EditTimeEditor(props: EditTimeEditorProps) {
  const { lesson, mode, state, now, lock, change, failure } = props;
  const errorText = failure?.kind === 'error' ? failure.text : null;
  return (
    <>
      <EditTimeFields
        lesson={lesson}
        mode={mode}
        state={state}
        tz={props.tz}
        now={now}
        onPick={(picked) => change({ picked })}
        // A start offered for the old length may not fit the new one.
        onDuration={(durationMin) => change({ durationMin, picked: null })}
        onReason={(reason) => change({ reason })}
      />
      <EditTimeConfirm
        lesson={lesson}
        mode={mode}
        state={state}
        now={now}
        payoutLocked={lock !== null}
        onNotify={props.setNotify}
      />
      {props.frozen && lock ? (
        <PayoutLockNotice lock={lock} original={lengthOf(lesson)} onRestore={props.restore} />
      ) : (
        errorText !== null && <ErrorLine message={errorText} />
      )}
      <Button
        label={props.pending ? t.common.saving : t.editTime.submit}
        onPress={props.save}
        busy={props.pending}
        disabled={!props.canSave}
      />
    </>
  );
}

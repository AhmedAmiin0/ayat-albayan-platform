import { Button, ButtonRow, t } from '@ab/web-kit';
import { EditTimeDone } from '@/features/teaching/schedule/edit-time/EditTimeDone';
import { EditTimeFields } from '@/features/teaching/schedule/edit-time/EditTimeFields';
import { EditTimeChange } from './EditTimeChange';
import type { EditTimeFormProps } from './EditTimeForm.types';
import { EditTimeProblem } from './EditTimeProblem';
import { useEditTimeForm } from './use-edit-time-form';

/** Edits this lesson in place (R-SCH-11); a closed payout month refuses length changes. */
export function EditTimeForm(props: EditTimeFormProps) {
  const f = useEditTimeForm(props);
  if (f.done) return <EditTimeDone result={f.done} onClose={props.onDone} />;
  return (
    <section aria-label={f.title} className="grid gap-4">
      <h3 className="font-display text-h4 font-bold">{f.title}</h3>
      {f.mode === 'move' && <p className="text-sm text-ink-2">{t.lessons.timeEdit.vsReschedule}</p>}
      <EditTimeFields
        mode={f.mode}
        tz={f.tz}
        value={f.value}
        onChange={f.patch}
        times={f.times}
        days={f.days}
        reasonMissing={f.missing}
      />
      <EditTimeChange lesson={props.lesson} form={f} />
      <EditTimeProblem form={f} />
      <ButtonRow className="sticky bottom-0 z-10 -mx-5 -mb-4 border-t border-rule bg-card px-5 py-3">
        {!f.conflicts && (
          <Button type="button" disabled={f.blocked} onClick={f.submit}>
            {t.lessons.timeEdit.submit}
          </Button>
        )}
        <Button type="button" variant="secondary" onClick={props.onBack}>
          {t.lessons.back}
        </Button>
      </ButtonRow>
    </section>
  );
}

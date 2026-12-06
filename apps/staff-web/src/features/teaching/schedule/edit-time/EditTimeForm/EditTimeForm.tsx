import { t } from '@ab/web-kit';
import { EditTimeDone } from '@/features/teaching/schedule/edit-time/EditTimeDone';
import { EditTimeFields } from '@/features/teaching/schedule/edit-time/EditTimeFields';
import { EditActions } from './EditActions';
import type { EditTimeFormProps } from './EditTimeForm.types';
import { TimeSummary } from './TimeSummary';
import { useEditTimeForm } from './use-edit-time-form';

export function EditTimeForm(props: EditTimeFormProps) {
  const { form, draft, ...edit } = useEditTimeForm(props);
  if (edit.done) return <EditTimeDone result={edit.done} onClose={props.onDone} />;
  return (
    <form.AppForm>
      <section aria-label={edit.title} className="grid gap-4">
        <h3 className="font-display text-h4 font-bold">{edit.title}</h3>
        {edit.mode === 'move' && (
          <p className="text-sm text-ink-2">{t.lessons.timeEdit.vsReschedule}</p>
        )}
        <form.FormFrame id={edit.formId} messages={edit.messages}>
          <EditTimeFields {...edit.fields} onChange={edit.patch}>
            <form.AppField name="reason" listeners={{ onChange: edit.clearSave }}>
              {(f) => <f.TextField {...edit.reason} />}
            </form.AppField>
          </EditTimeFields>
          <TimeSummary
            {...edit.summary}
            onNotify={edit.setNotify}
            payoutLocked={edit.lock !== null}
          />
        </form.FormFrame>
        <EditActions
          {...edit.actions}
          onBack={props.onBack}
          initialReason={draft.reason.trim()}
          submit={
            <form.FormSubmit
              form={edit.formId}
              label={t.lessons.timeEdit.submit}
              blocked={edit.blocked}
            />
          }
        />
      </section>
    </form.AppForm>
  );
}

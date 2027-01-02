import { Button, t } from '@ab/web-kit';
import { EverybodyNote } from '@/features/teaching/schedule/places/EverybodyNote';
import { CancelByRadios } from '@/features/teaching/schedule/reschedule/CancelByRadios';
import { ScopeRadios } from '@/features/teaching/schedule/reschedule/ScopeRadios';
import type { CancelFormProps } from './CancelForm.types';
import { useCancelForm } from './use-cancel-form';

export function CancelForm(props: CancelFormProps) {
  const { form, title, byOptions, messages } = useCancelForm(props);
  return (
    <form.AppForm>
      {/* This form is the confirm step, so the solid danger button stays (docs/07). */}
      <form.FormFrame
        label={title}
        submitLabel={t.lessons.cancelSubmit}
        variant="danger"
        messages={messages}
        actions={
          <Button type="button" variant="secondary" onClick={props.onBack}>
            {t.lessons.back}
          </Button>
        }
      >
        <h3 className="font-display text-h4 font-bold">{title}</h3>
        <EverybodyNote kind="cancel" students={props.lesson.students} placed={props.lesson} />
        {!props.correction && (
          <form.Field name="scope">
            {(f) => (
              <ScopeRadios
                value={f.state.value}
                onChange={f.handleChange}
                ruleAllowed={props.lesson.rule_id !== null}
                label={t.lessons.scopeLabelCancel}
              />
            )}
          </form.Field>
        )}
        <form.Field name="by">
          {(f) => (
            <CancelByRadios options={byOptions} value={f.state.value} onChange={f.handleChange} />
          )}
        </form.Field>
        <form.AppField name="reason">
          {(f) => <f.TextField label={t.lessons.reason} placeholder={t.lessons.reasonHint} />}
        </form.AppField>
      </form.FormFrame>
    </form.AppForm>
  );
}

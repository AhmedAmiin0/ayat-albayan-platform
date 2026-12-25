import { formErrorText, MoveReason, t } from '@ab/web-kit';
import { AdminCourseChange } from '@/features/teaching/booking';
import { ScopeRadios } from '@/features/teaching/schedule/reschedule/ScopeRadios';
import { MoveActions } from './MoveActions';
import { NewTime } from './NewTime';
import type { RescheduleFormProps } from './RescheduleForm.types';
import { useRescheduleForm } from './use-reschedule-form';

export function RescheduleForm(props: RescheduleFormProps) {
  const { form, formId, draft, messages, ...move } = useRescheduleForm(props);
  if (move.courseChange) return <AdminCourseChange {...move.courseChange} />;
  return (
    <form.AppForm>
      <section aria-label={t.lessons.rescheduleTitle} className="grid gap-4">
        <h3 className="font-display text-h4 font-bold">{t.lessons.rescheduleTitle}</h3>
        <form.FormFrame id={formId} messages={messages}>
          <form.Field name="scope">
            {(f) => (
              <ScopeRadios
                value={f.state.value}
                onChange={move.onScope}
                ruleAllowed={move.ruleAllowed}
                label={t.lessons.scopeLabelMove}
              />
            )}
          </form.Field>
          <NewTime {...move.time} teacherId={move.teacher.id} />
          {draft.scope === 'one' && (
            <form.Field name="reason">
              {(f) => (
                <MoveReason
                  value={f.state.value}
                  onChange={f.handleChange}
                  error={formErrorText(f.state.meta.errors, messages)}
                />
              )}
            </form.Field>
          )}
        </form.FormFrame>
        <MoveActions
          conflicts={move.conflicts}
          teacherTz={move.teacher.tz}
          busy={move.busy}
          onChangeSlot={move.changeSlot}
          onOverride={move.override}
          onBack={props.onBack}
          submit={
            <form.FormSubmit
              form={formId}
              label={t.lessons.rescheduleSubmit}
              blocked={!draft.startsAt}
            />
          }
        />
      </section>
    </form.AppForm>
  );
}

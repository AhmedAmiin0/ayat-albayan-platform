import { formErrorText, MoveReason, t } from '@ab/web-kit';
import { AdminCourseChange } from '@/features/teaching/booking';
import { ScopeRadios } from '@/features/teaching/schedule/reschedule/ScopeRadios';
import { MoveActions } from './MoveActions';
import { MoveHead } from './MoveHead';
import { NewTime } from './NewTime';
import type { RescheduleFormProps } from './RescheduleForm.types';
import { useRescheduleForm } from './use-reschedule-form';

export function RescheduleForm(props: RescheduleFormProps) {
  const { form, formId, draft, messages, ...move } = useRescheduleForm(props);
  if (move.courseChange) return <AdminCourseChange {...move.courseChange} />;
  return (
    <form.AppForm>
      <section aria-label={t.lessons.rescheduleTitle} className="grid gap-4">
        <MoveHead lesson={props.lesson} />
        <form.FormFrame id={formId} messages={messages}>
          <form.Field name="scope">
            {(f) => (
              <ScopeRadios
                value={f.state.value}
                onChange={f.handleChange}
                ruleAllowed={move.ruleAllowed}
                label={t.lessons.scopeLabelMove}
              />
            )}
          </form.Field>
          <NewTime {...move.time} />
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
          teacherTz={props.lesson.teacher.tz}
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

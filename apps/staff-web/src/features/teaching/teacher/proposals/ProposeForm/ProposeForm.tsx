import { Button, ClockOptions, Field, Select, t } from '@ab/web-kit';
import { timeOptions } from '@/features/people/teachers';
import type { ProposeFormProps } from './ProposeForm.types';
import { useProposeForm } from './use-propose-form';

/** Always inside a Dialog, which carries the title and the frame. */
export function ProposeForm(props: ProposeFormProps) {
  const { form, today, clockDir, noDate, messages } = useProposeForm(props);
  const words = t.teacherDash.propose;
  return (
    <form.AppForm>
      <form.FormFrame
        label={words.title}
        submitLabel={words.submit}
        blocked={noDate}
        messages={messages}
        actions={
          <Button type="button" variant="ghost" onClick={props.onBack}>
            {words.back}
          </Button>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <form.AppField name="date">
            {(f) => <f.TextField label={words.date} type="date" dir="ltr" min={today} />}
          </form.AppField>
          <form.Field name="time">
            {(f) => (
              <Field label={words.time}>
                {(p) => (
                  <Select
                    {...p}
                    dir={clockDir}
                    value={f.state.value}
                    onChange={(e) => f.handleChange(e.target.value)}
                  >
                    <ClockOptions times={timeOptions(f.state.value)} />
                  </Select>
                )}
              </Field>
            )}
          </form.Field>
        </div>
        <form.AppField name="note">
          {(f) => <f.TextField label={words.note} maxLength={500} />}
        </form.AppField>
      </form.FormFrame>
    </form.AppForm>
  );
}

import { Button, Field, FormAlert, Input, t } from '@ab/web-kit';
import { focusOnMount } from '@/lib/dom/mount-refs';
import type { ProposeFormProps } from './ProposeForm.types';
import { ProposeWhen } from './ProposeWhen';
import { useProposeForm } from './use-propose-form';

export function ProposeForm(props: ProposeFormProps) {
  const s = useProposeForm(props);

  return (
    <form
      noValidate
      aria-label={t.teacherDash.propose.title}
      className={s.className}
      onSubmit={s.onSubmit}
    >
      {s.titled && (
        <h4 ref={focusOnMount} tabIndex={-1} className="font-semibold outline-none">
          {t.teacherDash.propose.title}
        </h4>
      )}
      <ProposeWhen {...s.when} />
      <Field label={t.teacherDash.propose.note}>
        {(p) => (
          <Input
            {...p}
            value={s.note}
            maxLength={500}
            onChange={(e) => s.setNote(e.target.value)}
          />
        )}
      </Field>
      {s.error && <FormAlert>{s.error}</FormAlert>}
      <div className="flex flex-wrap justify-end gap-2.5">
        <Button type="button" variant="ghost" size="lg" onClick={s.onBack}>
          {t.teacherDash.propose.back}
        </Button>
        <Button type="submit" size="lg" disabled={!s.canSubmit}>
          {t.teacherDash.propose.submit}
        </Button>
      </div>
    </form>
  );
}

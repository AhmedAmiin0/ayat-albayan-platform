import { CANCEL_BY } from '@ab/schedule';
import { Button, Field, FormAlert, Input, ButtonRow, t } from '@ab/web-kit';
import { CORRECT_BY } from '@/features/teaching/schedule/correct/correct-by';
import { CancelByRadios } from '@/features/teaching/schedule/reschedule/CancelByRadios';
import { ScopeRadios } from '@/features/teaching/schedule/reschedule/ScopeRadios';
import type { CancelFormProps } from './CancelForm.types';
import { useCancelForm } from './use-cancel-form';

export function CancelForm(props: CancelFormProps) {
  const { lesson, onBack, correction } = props;
  const s = useCancelForm(props);

  return (
    <form noValidate aria-label={s.title} className="grid gap-4" onSubmit={s.onSubmit}>
      <h3 className="font-display text-h4 font-bold">{s.title}</h3>
      {!correction && (
        <ScopeRadios
          value={s.scope}
          onChange={s.setScope}
          ruleAllowed={lesson.rule_id !== null}
          label={t.lessons.scopeLabelCancel}
        />
      )}
      <CancelByRadios
        options={correction ? CORRECT_BY : CANCEL_BY}
        value={s.by}
        onChange={s.setBy}
      />
      <Field label={t.lessons.reason} error={s.missing ? t.common.required : undefined}>
        {(p) => (
          <Input
            {...p}
            value={s.reason}
            placeholder={t.lessons.reasonHint}
            onChange={(e) => s.onReason(e.target.value)}
          />
        )}
      </Field>
      {s.error && <FormAlert>{s.error}</FormAlert>}
      {/* This form is the confirm step, so the solid danger button stays (docs/07). */}
      <ButtonRow>
        <Button type="submit" variant="danger" disabled={s.pending}>
          {t.lessons.cancelSubmit}
        </Button>
        <Button type="button" variant="secondary" onClick={onBack}>
          {t.lessons.back}
        </Button>
      </ButtonRow>
    </form>
  );
}

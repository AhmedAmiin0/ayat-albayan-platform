import { Field, FormAlert, Input, t } from '@ab/web-kit';
import type { StartAnywayProps } from './StartAnyway.types';

/** What the lesson clashes with, and the reason it starts all the same (R-SCH-04). */
export function StartAnyway({ clashes, reason, isReasonMissing, onReason }: StartAnywayProps) {
  return (
    <div className="grid gap-2">
      <FormAlert>{t.meetings.conflict}</FormAlert>
      <ul className="grid gap-1 text-sm text-ink-2">
        {clashes.map(({ key, text }) => (
          <li key={key}>{text}</li>
        ))}
      </ul>
      <Field
        label={t.meetings.overrideReason}
        required
        error={isReasonMissing ? t.common.required : undefined}
      >
        {(p) => <Input {...p} value={reason} onChange={(e) => onReason(e.target.value)} />}
      </Field>
    </div>
  );
}

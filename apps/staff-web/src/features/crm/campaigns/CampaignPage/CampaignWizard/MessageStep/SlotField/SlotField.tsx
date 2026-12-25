import { Field, Input, RadioChips, t } from '@ab/web-kit';
import type { SlotFieldProps } from './SlotField.types';

/** One {{n}}: the person's first name with a fallback, or a fixed text with no digit. */
export function SlotField(p: SlotFieldProps) {
  const M = t.crm.campaigns.message;
  const label = p.value.source === 'text' ? M.text : M.fallback;
  const error = p.hasDigit ? t.crm.campaigns.noDigits : undefined;
  return (
    <div className="grid gap-2">
      <RadioChips
        name={`slot-${p.slot}`}
        legend={p.label}
        options={p.sources}
        value={p.value.source}
        onChange={p.onSource}
      />
      <Field label={label} error={error}>
        {(c) => <Input {...c} value={p.text} onChange={(e) => p.onText(e.target.value)} />}
      </Field>
    </div>
  );
}

import { Field, Select, t } from '@ab/web-kit';
import type { KindSelectProps } from './KindSelect.types';

/** The field's kind: text, number, date, yes/no or a choice from a list. */
export function KindSelect({ value, onChange, disabled, kinds }: KindSelectProps) {
  return (
    <Field label={t.crm.contacts.web.fields.kind}>
      {(p) => (
        <Select
          {...p}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          className="max-w-full"
        >
          {kinds.map((k) => (
            <option key={k.value} value={k.value}>
              {k.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

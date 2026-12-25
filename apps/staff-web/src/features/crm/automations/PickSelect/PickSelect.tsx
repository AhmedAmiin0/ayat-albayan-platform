import { Field, Select, t } from '@ab/web-kit';
import type { PickSelectProps } from './PickSelect.types';

/** One labelled kit select over a list of options; a choose line until something is picked. */
export function PickSelect({ label, value, options, onPick, disabled = [] }: PickSelectProps) {
  return (
    <Field label={label}>
      {(control) => (
        <Select
          {...control}
          value={value}
          onChange={(e) => onPick(e.target.value)}
          className="min-h-11"
        >
          <option value="">{t.crm.automations.choose}</option>
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={disabled.includes(o.value)}>
              {o.label}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

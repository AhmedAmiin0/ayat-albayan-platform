import { Input, Select, t } from '@ab/web-kit';
import type { FieldValueInputProps } from './FieldValueInput.types';
import { useFieldValueInput } from './use-field-value-input';

/** A custom field's value in the control its kind needs: text, number, date, yes/no, choice. */
export function FieldValueInput(props: FieldValueInputProps) {
  const v = useFieldValueInput(props);
  return v.input === null ? (
    <Select
      aria-label={props.label}
      value={props.value}
      disabled={props.disabled}
      onChange={(e) => props.onChange(e.target.value)}
      className="max-w-full"
    >
      <option value="">{t.common.unset}</option>
      {v.options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  ) : (
    <Input
      id={v.id}
      aria-label={props.label}
      type={v.input}
      dir={v.input === 'text' ? 'auto' : 'ltr'}
      value={props.value}
      disabled={props.disabled}
      onChange={(e) => props.onChange(e.target.value)}
    />
  );
}

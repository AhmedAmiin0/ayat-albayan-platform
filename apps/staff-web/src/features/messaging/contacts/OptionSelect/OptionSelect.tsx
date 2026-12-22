import { Select } from '@ab/web-kit';
import type { OptionSelectProps } from './OptionSelect.types';

/** The kit Select over value and label pairs, with an optional empty first choice. */
export function OptionSelect(props: OptionSelectProps) {
  return (
    <Select
      id={props.id}
      aria-label={props.id === undefined ? props.label : undefined}
      value={props.value}
      disabled={props.disabled}
      onChange={(e) => props.onChange(e.target.value)}
      className="w-auto max-w-full"
    >
      {props.placeholder !== undefined && <option value="">{props.placeholder}</option>}
      {props.options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </Select>
  );
}

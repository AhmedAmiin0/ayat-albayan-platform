import { Select } from '@ab/web-kit';
import type { CodeSelectProps } from './CodeSelect.types';

/** A select of fixed codes; a stored code outside the list stays selectable, so a save keeps it. */
export function CodeSelect({ control, value, options, onValue }: CodeSelectProps) {
  return (
    <Select
      {...control}
      className="w-[140px]"
      value={value}
      onChange={(e) => onValue(e.target.value)}
    >
      {[...new Set([value, ...options])].map((c) => (
        <option key={c} value={c}>
          {c}
        </option>
      ))}
    </Select>
  );
}

import { tzChoices, tzOptionLabel } from '@ab/time';
import { Select } from '@ab/web-kit/components/ui/form/Select';
import type { TimeZoneSelectProps } from './TimeZoneSelect.types';
import { CITY } from './time-zone-select.helpers';

/** Rule 6: zones are picked, never typed; a stored zone outside the list stays selectable. */
export function TimeZoneSelect({ value, onValue, ...props }: TimeZoneSelectProps) {
  return (
    <Select {...props} value={value} onChange={(e) => onValue(e.target.value)}>
      {tzChoices(value).map((id) => (
        <option key={id} value={id}>
          {tzOptionLabel(id, CITY[id])}
        </option>
      ))}
    </Select>
  );
}

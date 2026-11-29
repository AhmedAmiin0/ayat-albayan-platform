import { Input, Select, TimeZoneSelect } from '@ab/web-kit';
import {
  inputProps,
  isSelect,
} from '@/features/people/students/profile/StudentProfileForm/profile-fields';
import type { ProfileControlProps } from './ProfileControl.types';

/** The time zone picker, a select, or a text input (age is a number), per field. */
export function ProfileControl({
  name,
  control,
  value,
  onValue,
  onSelect,
  options,
}: ProfileControlProps) {
  const text = inputProps(name);
  if (name === 'tz') return <TimeZoneSelect {...control} value={value} onValue={onValue} />;
  if (isSelect(name)) {
    return (
      <Select {...control} value={value} onChange={(e) => onSelect(name, e.target.value)}>
        {options[name].map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
    );
  }
  return <Input {...control} {...text} value={value} onChange={(e) => onValue(e.target.value)} />;
}

import { Input, Select, TimeZoneSelect } from '@ab/web-kit';
import { isSelect } from '@/features/people/students/profile/StudentProfileForm/profile-fields';
import type { ProfileControlProps } from './ProfileControl.types';

const LTR: readonly string[] = ['meeting_link_override', 'age'];

/** The time zone picker, a select, or a text input (age is a number), per field. */
export function ProfileControl({
  name,
  control,
  value,
  onValue,
  onSelect,
  options,
}: ProfileControlProps) {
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
  const age = name === 'age';
  return (
    <Input
      {...control}
      value={value}
      dir={LTR.includes(name) ? 'ltr' : undefined}
      type={age ? 'number' : 'text'}
      inputMode={age ? 'numeric' : undefined}
      onChange={(e) => onValue(e.target.value)}
    />
  );
}

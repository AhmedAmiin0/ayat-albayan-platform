import { Field, Input, t } from '@ab/web-kit';
import type { MeetingTitleFieldProps } from './MeetingTitleField.types';

export function MeetingTitleField({ label, value, onChange }: MeetingTitleFieldProps) {
  return (
    <Field label={label}>
      {(p) => (
        <Input
          {...p}
          value={value}
          maxLength={60}
          placeholder={t.meetings.internal.titlePlaceholder}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

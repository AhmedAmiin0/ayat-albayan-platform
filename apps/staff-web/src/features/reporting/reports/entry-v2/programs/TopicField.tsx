import { Field, Input } from '@ab/web-kit';

export interface TopicFieldProps {
  label: string;
  value: string | null;
  onChange: (value: string) => void;
}

/** 300 characters at most. */
export function TopicField({ label, value, onChange }: TopicFieldProps) {
  return (
    <Field label={label}>
      {(control) => (
        <Input
          {...control}
          maxLength={300}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

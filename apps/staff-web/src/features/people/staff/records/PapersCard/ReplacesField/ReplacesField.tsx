import { RadioChips, t } from '@ab/web-kit';
import { optionsOf } from './replaces-field.helpers';
import type { ReplacesFieldProps } from './ReplacesField.types';
import { useReplacesField } from './use-replaces-field';

/** Which older paper of the kind this one takes the place of. */
export function ReplacesField({ older, value, onChange }: ReplacesFieldProps) {
  const { name } = useReplacesField();
  if (older.length === 0) return null;
  return (
    <RadioChips
      name={name}
      legend={t.hr.file.papers.form.replaces}
      options={optionsOf(older)}
      value={value}
      onChange={onChange}
    />
  );
}

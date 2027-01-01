import { teacherWithTag } from '@ab/client-core';
import { Field, Select, t } from '@ab/web-kit';
import { selectHint } from './teacher-select.helpers';
import type { TeacherSelectProps } from './TeacherSelect.types';

/** Teachers by name; for a girl the options and the line below say who may teach her. */
export function TeacherSelect(props: TeacherSelectProps) {
  const { label, error, required, teachers, none, disabled, value, onChange } = props;
  return (
    <Field label={label} hint={selectHint(props)} error={error} required={required}>
      {(control) => (
        <Select
          {...control}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
        >
          {none !== undefined && <option value="">{none}</option>}
          {teachers?.map((card) => (
            <option key={card.id} value={card.id} disabled={card.isOff}>
              {teacherWithTag({ name: card.name, card, words: t.genderRule })}
            </option>
          ))}
        </Select>
      )}
    </Field>
  );
}

import { Field, TimeZoneSelect, t } from '@ab/web-kit';
import { SourceField } from '@/features/people/guardians';
import { ProgramField } from '@/features/people/students/profile/ProgramField';
import { TeacherField } from '@/features/people/students/profile/TeacherField';
import type { StudentPlacementFieldsProps } from './StudentPlacementFields.types';

export function StudentPlacementFields({ state }: StudentPlacementFieldsProps) {
  const { form, compact } = state;
  return (
    <>
      <form.Field name="tz">
        {(field) => (
          <Field label={t.students.tz}>
            {(p) => (
              <TimeZoneSelect {...p} value={field.state.value} onValue={field.handleChange} />
            )}
          </Field>
        )}
      </form.Field>
      {!compact && (
        <form.Field name="program">
          {(field) => <ProgramField value={field.state.value} onChange={field.handleChange} />}
        </form.Field>
      )}
      <form.Field name="teacher_id">
        {(field) => <TeacherField value={field.state.value} onChange={field.handleChange} />}
      </form.Field>
      {!compact && (
        <form.Field name="source">
          {(field) => <SourceField value={field.state.value} onChange={field.handleChange} />}
        </form.Field>
      )}
    </>
  );
}

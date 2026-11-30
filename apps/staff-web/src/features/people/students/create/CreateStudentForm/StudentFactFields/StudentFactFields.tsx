import { ageError } from '@/features/people/students/create/create-student';
import {
  AgeField,
  ContactIsSelfField,
  GenderField,
} from '@/features/people/students/profile/FactFields';
import type { StudentFactFieldsProps } from './StudentFactFields.types';

export function StudentFactFields({ state }: StudentFactFieldsProps) {
  const { form, formId } = state;
  return (
    <>
      <form.Field name="contactIsSelf">
        {(field) => (
          <ContactIsSelfField
            name={`${formId}-contact`}
            value={field.state.value}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="age" validators={{ onSubmit: ({ value }) => ageError(value) }}>
        {(field) => (
          <AgeField
            value={field.state.value}
            error={field.state.meta.errors[0]}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Field name="gender">
        {(field) => <GenderField value={field.state.value} onChange={field.handleChange} />}
      </form.Field>
    </>
  );
}

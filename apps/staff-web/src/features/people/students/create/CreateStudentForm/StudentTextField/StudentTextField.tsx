import { Field, Input, PhonePreview } from '@ab/web-kit';
import { TEXT_FIELDS } from '@/features/people/students/create/CreateStudentForm/text-fields';
import type { StudentTextFieldProps } from './StudentTextField.types';

export function StudentTextField({ state, name }: StudentTextFieldProps) {
  const f = TEXT_FIELDS[name];
  const isPhone = name === 'guardianPhone';
  return (
    <state.form.Field name={name} validators={{ onSubmit: ({ value }) => f.check(value) }}>
      {(field) => (
        <Field label={f.label} hint={f.hint} error={field.state.meta.errors[0]} required>
          {(p) => (
            <>
              <Input
                {...p}
                required
                value={field.state.value}
                data-autofocus={name === 'name' || undefined}
                readOnly={(isPhone && state.lockedPhone) || undefined}
                dir={f.dir}
                type={f.type ?? 'text'}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {isPhone && <PhonePreview value={field.state.value} />}
            </>
          )}
        </Field>
      )}
    </state.form.Field>
  );
}

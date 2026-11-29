import { Field } from '@ab/web-kit';
import { PROFILE_LABELS } from '@/features/people/students/profile/profile-form';
import { ContactIsSelfField } from '@/features/people/students/profile/FactFields';
import { StatusRouteDialogs } from '@/features/teaching/course-actions';
import { FIELDS } from './profile-fields';
import { ProfileControl } from './ProfileControl';
import { SaveRow } from './SaveRow';
import type { StudentProfileFormProps } from './StudentProfileForm.types';
import { useStudentProfileForm } from './use-student-profile-form';

/** Editable student profile (R-STU-05), saved with PATCH /students/:id. */
export function StudentProfileForm(props: StudentProfileFormProps) {
  const { form, message, status, pick, hintOf, done, options, submit } =
    useStudentProfileForm(props);
  return (
    <form className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3" onSubmit={submit}>
      {FIELDS.map((name) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <Field id={`p-${name}`} label={PROFILE_LABELS[name]} hint={hintOf(name)}>
              {(p) => (
                <ProfileControl
                  name={name}
                  control={p}
                  value={field.state.value}
                  onValue={field.handleChange}
                  onSelect={(n, v) => pick(n, v, field.handleChange)}
                  options={options}
                />
              )}
            </Field>
          )}
        </form.Field>
      ))}
      <form.Field name="contact_is_self">
        {(field) => (
          <ContactIsSelfField
            name="p-contact_is_self"
            value={field.state.value}
            onChange={field.handleChange}
          />
        )}
      </form.Field>
      <form.Subscribe selector={(s) => s.isSubmitting}>
        {(submitting) => <SaveRow submitting={submitting} message={message} />}
      </form.Subscribe>
      <StatusRouteDialogs
        studentId={props.student.id}
        ask={status.ask}
        chatPhone={props.chatPhone}
        onClose={status.close}
        onDone={done}
      />
    </form>
  );
}

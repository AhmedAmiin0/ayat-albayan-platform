import { Field, Input, PhonePreview, t } from '@ab/web-kit';
import type { SetField, TeacherForm } from './teacher-form';
import { TeacherIdentityFields } from './TeacherIdentityFields';
import { TeacherMeetingModeField } from './TeacherMeetingModeField';
import { TeacherProgramsField } from './TeacherProgramsField';
import type { Teacher } from '@ab/shared';

interface Props {
  form: TeacherForm;
  set: SetField;
  teacher?: Teacher | null;
}

/** R-TCH-01: phone and link are LTR islands. */
export function TeacherFormFields({ form, set, teacher = null }: Props) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TeacherIdentityFields form={form} set={set} />
      <TeacherProgramsField form={form} set={set} />
      <Field label={t.teachers.phone}>
        {(p) => (
          <>
            <Input
              {...p}
              type="tel"
              dir="ltr"
              autoComplete="off"
              value={form.phone_e164}
              onChange={(e) => set('phone_e164', e.target.value)}
            />
            <PhonePreview value={form.phone_e164} />
          </>
        )}
      </Field>
      <Field label={t.teachers.meetingLink}>
        {(p) => (
          <Input
            {...p}
            type="url"
            dir="ltr"
            value={form.meeting_link}
            onChange={(e) => set('meeting_link', e.target.value)}
          />
        )}
      </Field>
      <TeacherMeetingModeField form={form} set={set} teacher={teacher} />
    </div>
  );
}

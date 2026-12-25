import { GENDERS, PROGRAMS, STUDENT_STATUSES } from '@ab/catalog';
import { useForm, useSelector } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import {
  Button,
  Field,
  Input,
  Select,
  TimeZoneSelect,
  t,
  FormAlert,
} from '@ab/web-kit';
import { PROFILE_LABELS, toProfileValues, type ProfileValues } from '@/features/people/students/profile/profile-form';
import { saveProfile } from '@/features/people/students/profile/save-profile';
import { SavedNote } from '@/features/people/students/profile/SavedNote';
import { useTeacherChoices } from '@/features/people/students/profile/use-teacher-choices';
import { ContactIsSelfField } from '@/features/people/students/profile/FactFields';
import { StatusRouteDialogs, useStatusPick } from '@/features/teaching/course-actions';
import type { StudentProfile } from '@ab/shared';

type SelectName = 'gender' | 'program' | 'status' | 'teacher_id';
type FieldName = Exclude<keyof ProfileValues, 'contact_is_self'>;

const FIELDS: FieldName[] = [
  'name', 'age', 'gender', 'status', 'teacher_id', 'program', 'level', 'memorized',
  'goal', 'riwaya', 'tz', 'meeting_link_override', 'notes',
];
const LTR: FieldName[] = ['meeting_link_override', 'age'];
const HINTS: Partial<Record<FieldName, string>> = {
  meeting_link_override: t.students.meetingLinkHint,
};
const SELECTS: readonly FieldName[] = ['gender', 'program', 'status', 'teacher_id'];
const isSelect = (name: FieldName): name is SelectName => SELECTS.includes(name);

/** The status picked, or undefined for every other select. */
const statusOf = (name: SelectName, value: string) =>
  name === 'status' ? STUDENT_STATUSES.find((s) => s === value) : undefined;

interface StudentProfileFormProps {
  student: StudentProfile;
  /** The guardian's phone: the stop's done block opens the chat. */
  chatPhone?: string | undefined;
}

/** Editable student profile (R-STU-05), saved with PATCH /students/:id. */
export function StudentProfileForm({ student, chatPhone }: StudentProfileFormProps) {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  // Pause and stop statuses lead to their dialogs; other statuses are set at once.
  const status = useStatusPick(student.id);
  const pick = (name: SelectName, value: string, set: (v: never) => void) => {
    const picked = statusOf(name, value);
    const put = () => set(value as never);
    if (picked) status.pick(picked, put);
    else put();
  };
  // The values the form loaded: only changed fields are sent, a changed status with expected_status.
  const base = useRef(toProfileValues(student));
  const form = useForm({
    defaultValues: toProfileValues(student),
    onSubmit: async ({ value }) => {
      const values = { ...value, teacher_id: teachers.sent(value.teacher_id) };
      const r = await saveProfile({ student, values, base: base.current, queryClient });
      setMessage(r.message);
      if (r.saved) {
        base.current = r.saved;
        form.reset(r.saved, { keepDefaultValues: true });
      }
      if (r.current) {
        base.current = { ...base.current, status: r.current };
        form.setFieldValue('status', r.current);
      }
    },
  });
  const teachers = useTeacherChoices(student, useSelector(form.store, (s) => s.values.gender));
  const hints = { ...HINTS, status: status.hint, teacher_id: teachers.hint };

  const selects: Record<SelectName, { value: string; label: string }[]> = {
    gender: [{ value: '', label: '—' }, ...GENDERS.map((g) => ({ value: g, label: t.enums.gender[g] }))],
    program: PROGRAMS.map((p) => ({ value: p, label: t.enums.program[p] })),
    status: STUDENT_STATUSES.map((s) => ({ value: s, label: t.enums.studentStatus[s] })),
    teacher_id: teachers.options,
  };
  const shown = (name: SelectName, value: string) =>
    name === 'teacher_id' ? teachers.shown(value) : value;
  // An untouched form follows a refetched student (useForm resets it from the new defaults first).
  useEffect(() => {
    if (!form.state.isTouched) base.current = toProfileValues(student);
  }, [student, form]);

  return (
    <form
      className="grid gap-x-6 gap-y-4 sm:grid-cols-2 xl:grid-cols-3"
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      {FIELDS.map((name) => (
        <form.Field key={name} name={name}>
          {(field) => (
            <Field id={`p-${name}`} label={PROFILE_LABELS[name]} hint={hints[name]}>
              {(p) =>
                name === 'tz' ? (
                  <TimeZoneSelect {...p} value={field.state.value} onValue={(tz) => field.handleChange(tz)} />
                ) : isSelect(name) ? (
                  <Select {...p} value={shown(name, field.state.value)}
                    onChange={(e) => pick(name, e.target.value, field.handleChange)}>
                    {selects[name].map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </Select>
                ) : (
                  <Input {...p} value={field.state.value} dir={LTR.includes(name) ? 'ltr' : undefined}
                    type={name === 'age' ? 'number' : 'text'} inputMode={name === 'age' ? 'numeric' : undefined}
                    onChange={(e) => field.handleChange(e.target.value)} />
                )
              }
            </Field>
          )}
        </form.Field>
      ))}
      <form.Field name="contact_is_self">
        {(field) => <ContactIsSelfField name="p-contact_is_self" value={field.state.value} onChange={field.handleChange} />}
      </form.Field>
      <div className="flex flex-wrap items-center gap-3 border-t border-rule pt-4 sm:col-span-full">
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(submitting) => (
            <Button type="submit" disabled={submitting}>{submitting ? t.common.saving : t.common.save}</Button>
          )}
        </form.Subscribe>
        {message && (message.ok ? <SavedNote>{message.text}</SavedNote> : <FormAlert>{message.text}</FormAlert>)}
      </div>
      <StatusRouteDialogs
        studentId={student.id}
        ask={status.ask}
        chatPhone={chatPhone}
        onClose={status.close}
        onDone={(text) => {
          status.close();
          setMessage({ ok: true, text });
        }}
      />
    </form>
  );
}

import { useForm } from '@tanstack/react-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState, type SubmitEvent } from 'react';
import { teacherOptionsQuery } from '@/features/people/students/api';
import { toProfileValues } from '@/features/people/students/profile/profile-form';
import { saveProfile } from '@/features/people/students/profile/save-profile';
import { useFollowLoaded } from '@/features/people/students/profile/use-follow-loaded';
import { useStatusPick } from '@/features/teaching/course-actions';
import { HINTS, selectOptions, statusOf } from './profile-fields';
import type {
  FieldName,
  ProfileMessage,
  SelectName,
  StudentProfileFormProps,
} from './StudentProfileForm.types';

/** The profile form, its select options and the status pick (R-STU-05). */
export function useStudentProfileForm({ student }: StudentProfileFormProps) {
  const queryClient = useQueryClient();
  const { data: teachers = [] } = useQuery(teacherOptionsQuery);
  const [message, setMessage] = useState<ProfileMessage | null>(null);
  // Pause and stop statuses lead to their dialogs; other statuses are set at once.
  const status = useStatusPick(student.id);
  // Only fields changed from the loaded values are sent; a changed status adds expected_status.
  const baseRef = useRef(toProfileValues(student));
  const form = useForm({
    defaultValues: toProfileValues(student),
    onSubmit: async ({ value }) => {
      const r = await saveProfile({ student, values: value, base: baseRef.current, queryClient });
      setMessage(r.message);
      if (r.saved) {
        baseRef.current = r.saved;
        form.reset(r.saved, { keepDefaultValues: true });
      }
      if (r.current) {
        baseRef.current = { ...baseRef.current, status: r.current };
        form.setFieldValue('status', r.current);
      }
    },
  });
  useFollowLoaded(student, form, baseRef);
  const pick = (name: SelectName, value: string, set: (v: string) => void) => {
    const picked = statusOf(name, value);
    const put = () => set(value);
    if (picked) status.pick(picked, put);
    else put();
  };
  const hintOf = (name: FieldName) => (name === 'status' ? status.hint : HINTS[name]);
  const done = (text: string) => {
    status.close();
    setMessage({ ok: true, text });
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    void form.handleSubmit();
  };
  const options = selectOptions(teachers);
  return { form, message, status, pick, hintOf, done, options, submit };
}

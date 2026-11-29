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
  // The status the form loaded (not picked by the admin): sent as expected_status.
  const loadedRef = useRef(student.status);
  const form = useForm({
    defaultValues: toProfileValues(student),
    onSubmit: async ({ value }) => {
      const r = await saveProfile({
        student,
        values: value,
        loaded: loadedRef.current,
        queryClient,
      });
      setMessage(r.message);
      if (r.saved) {
        loadedRef.current = r.saved.status;
        form.reset(r.saved, { keepDefaultValues: true });
      }
      if (r.current) {
        loadedRef.current = r.current;
        form.setFieldValue('status', r.current);
      }
    },
  });
  useFollowLoaded(student, form, loadedRef);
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

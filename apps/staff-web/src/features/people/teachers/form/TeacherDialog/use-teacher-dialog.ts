import { tidyUsername, usernameApiError, usernameChange } from '@ab/client-core';
import type { TeacherCreate, Teacher } from '@ab/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import { teacherKeys, userKeys } from '@/features/people/keys';
import { saveTeacher } from '@/features/people/teachers/api';
import {
  apiErrorMessage,
  emptyTeacherForm,
  toTeacherForm,
  validateTeacher,
  type SetField,
} from '@/features/people/teachers/form/teacher-form';

/** The POST / PATCH body; `username` only when it changed (docs/30). */
type Payload = TeacherCreate & { username?: string | null };

export function useTeacherDialog(teacher: Teacher | null, onClose: () => void) {
  const queryClient = useQueryClient();
  const formId = useId();
  const [form, setForm] = useState(() => (teacher ? toTeacherForm(teacher) : emptyTeacherForm()));
  const [username, setUsername] = useState(teacher?.username ?? '');
  const [error, setError] = useState<string | null>(null);
  const set: SetField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const save = useMutation({
    mutationFn: (payload: Payload) => saveTeacher(teacher?.id ?? null, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: teacherKeys.all });
      await queryClient.invalidateQueries({ queryKey: userKeys.all });
      onClose();
    },
    onError: (e) =>
      setError(usernameApiError(e, t.familyAuth.teacherUsername) ?? apiErrorMessage(e)),
  });

  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const result = validateTeacher(form);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setUsername(tidyUsername(username));
    const name = teacher
      ? usernameChange(teacher.username, username, t.familyAuth.teacherUsername)
      : null;
    if (name && !name.ok) {
      setError(name.error);
      return;
    }
    setError(null);
    save.mutate({ ...result.payload, ...name?.body });
  };
  return { formId, form, set, username, setUsername, error, save, submit };
}

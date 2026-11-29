import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { t } from '@ab/web-kit';
import { updateUser, USERS_KEY } from '@/features/people/users/api';
import type { ActionMode } from '@/features/people/users/actions/UserActions';
import type { FormErrors } from '@/features/people/users/validation';
import { editBody, editErrors, initialEditForm, type EditForm } from './edit-form';
import type { UserEditorProps } from './UserEditor';

export function useUserEditor({ user, options, onClose, onDone }: UserEditorProps) {
  const queryClient = useQueryClient();
  const formId = useId();
  const [form, setForm] = useState<EditForm>(() => initialEditForm(user, options));
  const [errors, setErrors] = useState<FormErrors>({});
  const [mode, setMode] = useState<ActionMode | null>(null);
  const save = useMutation({
    mutationFn: updateUser,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
      onDone(t.users.toast.saved);
    },
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const found = editErrors(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const body = editBody(user, form, options);
    if (body) save.mutate({ id: user.id, body });
    else onClose();
  };
  const back = () => setMode(null);
  return { formId, form, setForm, errors, mode, setMode, save, submit, back };
}

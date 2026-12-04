import type { ActionMode } from '@ab/client-core';
import { t } from '@ab/mobile-kit';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { editBody, editErrors, initialEditForm, type EditForm } from '@/users/edit/edit-form';
import { USERS_KEY, usersApi } from '@/users/shared/api';
import { backToUsers } from '@/users/shared/nav';
import type { FormErrors } from '@/users/shared/validation';
import type { UserEditorProps } from './UserEditor.types';

export function useUserEditor({ user, options }: Omit<UserEditorProps, 'canWrite'>) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<EditForm>(() => initialEditForm(user, options));
  const [errors, setErrors] = useState<FormErrors>({});
  const [mode, setMode] = useState<ActionMode | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const done = (message: string) => {
    setMode(null);
    setNotice(message);
  };
  const save = useMutation({
    mutationFn: usersApi.updateUser,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
      done(t.users.toast.saved);
    },
  });
  const submit = () => {
    setNotice(null);
    const found = editErrors(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    const body = editBody(user, form, options);
    if (body) save.mutate({ id: user.id, body });
    else backToUsers();
  };
  return { form, setForm, errors, mode, setMode, notice, done, save, submit };
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { createUser, roleOptionsQuery, USERS_KEY } from '@/features/people/users/api';
import {
  initialCreateForm,
  type CreateForm,
  type Prefill,
} from '@/features/people/users/create/create-form';
import { createBody, createErrors, type FormErrors } from '@/features/people/users/validation';
import type { Issued } from './CreateUserDialog.types';

export function useCreateUserDialog(prefill: Prefill | undefined) {
  const queryClient = useQueryClient();
  const formId = useId();
  const options = useQuery(roleOptionsQuery);
  const [form, setForm] = useState<CreateForm>(() => initialCreateForm(prefill));
  const [errors, setErrors] = useState<FormErrors>({});
  // Only here: no query or storage ever holds the credential.
  const [issued, setIssued] = useState<Issued | null>(null);
  const create = useMutation({
    mutationFn: createUser,
    gcTime: 0,
    onSuccess: async (result) => {
      setIssued({ credential: result.credential });
      await queryClient.invalidateQueries({ queryKey: USERS_KEY });
    },
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const found = createErrors(form);
    setErrors(found);
    if (Object.keys(found).length === 0) create.mutate(createBody(form));
  };
  return { formId, options: options.data ?? [], form, setForm, errors, issued, create, submit };
}

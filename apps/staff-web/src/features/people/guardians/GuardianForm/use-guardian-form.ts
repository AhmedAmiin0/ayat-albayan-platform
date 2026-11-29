import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState, type SubmitEvent } from 'react';
import { ApiError, t } from '@ab/web-kit';
import { STUDENTS_KEY } from '@/features/people/students';
import { GUARDIANS_KEY, updateGuardian } from '@/features/people/guardians/api';
import {
  guardianPatch,
  guardianValues,
  type GuardianErrors,
  type GuardianValues,
} from '@/features/people/guardians/guardian-form';
import type { GuardianFormProps } from './GuardianForm.types';

const isPhoneTaken = (error: unknown) => error instanceof ApiError && error.status === 409;

export function useGuardianForm({ guardian, onDone }: GuardianFormProps) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<GuardianValues>(() => guardianValues(guardian));
  const [errors, setErrors] = useState<GuardianErrors>({});
  const save = useMutation({
    mutationFn: updateGuardian,
    onSuccess: async () => {
      for (const queryKey of [GUARDIANS_KEY, STUDENTS_KEY]) {
        await queryClient.invalidateQueries({ queryKey });
      }
      onDone(t.guardians.updated);
    },
  });
  const set = (patch: Partial<GuardianValues>) => setValues((v) => ({ ...v, ...patch }));
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const r = guardianPatch(values);
    if (!r.ok) {
      setErrors(r.errors);
      return;
    }
    setErrors({});
    save.mutate({ id: guardian.id, patch: r.patch });
  };
  const failed = isPhoneTaken(save.error) ? t.guardians.phoneTaken : t.common.error;
  return { values, errors, set, save, submit, failed };
}

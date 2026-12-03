import type { CredentialMode, IssuedCredential, UserDetail } from '@ab/shared';
import { useMutation } from '@tanstack/react-query';
import { useId, useState, type SubmitEvent } from 'react';
import { usersApi } from '@/features/people/users/api';
import { passwordError } from '@/features/people/users/validation';
import { resetBody } from './reset-body';

export function useResetPasswordDialog(user: UserDetail) {
  const formId = useId();
  const [mode, setMode] = useState<CredentialMode>('generate');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [issued, setIssued] = useState<{ credential: IssuedCredential | null } | null>(null);
  const reset = useMutation({
    mutationFn: usersApi.resetPassword,
    gcTime: 0,
    onSuccess: (r) => setIssued({ credential: r.credential }),
  });
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    const problem = mode === 'set' ? passwordError(password) : undefined;
    setError(problem);
    if (!problem) reset.mutate({ id: user.id, body: resetBody(mode, password) });
  };
  return { formId, mode, setMode, password, setPassword, error, issued, reset, submit };
}

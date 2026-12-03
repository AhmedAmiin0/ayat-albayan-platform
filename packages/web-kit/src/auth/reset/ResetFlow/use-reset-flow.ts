import { useId, useState } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { codeOf } from '@ab/web-kit/auth/code/code-boxes';
import { useCodeFlow } from '@ab/web-kit/auth/code/use-code-flow';
import { authApi } from '@ab/web-kit/auth/login/auth-api';
import { newPasswordProblem } from '@ab/web-kit/auth/reset/reset-checks';
import type { ResetFlowProps } from './ResetFlow.types';

const F = t.familyAuth;

/** The reset flow's fields, its code flow and the save that checks the code and both passwords. */
export function useResetFlow({ onDone }: ResetFlowProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const flow = useCodeFlow((value) => authApi.forgot({ identifier: value }));
  const titleId = useId();

  const save = () =>
    flow.guard(async () => {
      const code = codeOf(flow.digits);
      if (code === null || flow.target === null) return F.errors.code_incomplete;
      const problem = newPasswordProblem(password, confirm);
      if (problem) return problem;
      await authApi.reset({ identifier: flow.target, code, password });
      onDone(true);
      return undefined;
    });

  return {
    fields: { identifier, setIdentifier, password, setPassword, confirm, setConfirm },
    flow,
    titleId,
    request: () => void flow.request(identifier.trim()),
    save: () => void save(),
  };
}

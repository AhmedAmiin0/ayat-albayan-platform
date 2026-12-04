import { checkedRouteForm, passwordChangeIssues } from '@ab/client-core';
import { accountRoutes, DEFAULT_PASSWORD_MIN } from '@ab/shared';
import { t, useAppForm } from '@ab/web-kit';
import { changePassword } from '@/features/people/account/api';
import { CODE_FIELDS } from '@/features/people/account/errors';
import type { SectionProps } from '@/features/people/account/sections/section-props';
import { useAccountSave } from '@/features/people/account/use-account-save';
import { passwordMessages } from './password-messages';

const EMPTY = { current_password: '', new_password: '', confirm: '' };

/** R-ACC-04: checked here, then PUT /me/password; a success empties the three fields. */
export function usePasswordSection({ onDone }: Pick<SectionProps, 'onDone'>) {
  const save = useAccountSave({
    save: changePassword,
    toast: t.account.toast.password,
    onDone,
    onSaved: (): void => form.reset(),
  });
  const form = useAppForm(
    checkedRouteForm({
      route: accountRoutes.password,
      defaultValues: EMPTY,
      send: save.send,
      check: (value) => passwordChangeIssues(value),
      codeFields: CODE_FIELDS,
    }),
  );
  const messages = passwordMessages();
  const secret = { type: 'password', required: true, messages } as const;
  const fresh = { ...secret, autoComplete: 'new-password' } as const;
  const fields = {
    current: {
      ...secret,
      label: t.account.currentPassword,
      hint: t.account.currentPasswordHint,
      autoComplete: 'current-password',
    },
    next: {
      ...fresh,
      label: t.account.password.new,
      hint: t.account.password.hint.replace('{n}', String(DEFAULT_PASSWORD_MIN)),
    },
    confirm: { ...fresh, label: t.account.password.confirm },
  } as const;
  return { form, fields };
}

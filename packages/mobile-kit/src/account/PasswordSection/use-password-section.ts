import { checkedRouteForm, passwordChangeIssues } from '@ab/client-core';
import { accountRoutes } from '@ab/shared';
import { t } from '../../lib/i18n/i18n';
import { useAppForm } from '../../ui/form/route';
import { changePassword } from '../account-api';
import { CODE_FIELD } from '../account-errors';
import { useAccountAction } from '../use-account-action';
import { passwordMessages } from './password-messages';

const EMPTY = { current_password: '', new_password: '', confirm: '' };

/** R-ACC-04: checked here, then PUT /me/password; a success empties the three fields. */
export function usePasswordSection() {
  const action = useAccountAction({
    run: changePassword,
    success: t.account.toast.password,
    onDone: (): void => form.reset(),
  });
  const form = useAppForm(
    checkedRouteForm({
      route: accountRoutes.password,
      defaultValues: EMPTY,
      send: action.send,
      check: (value) => passwordChangeIssues(value),
      codeFields: CODE_FIELD,
    }),
  );
  return { form, notice: action.notice, messages: passwordMessages() };
}

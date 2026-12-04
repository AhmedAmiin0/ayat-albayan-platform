import { DEFAULT_PASSWORD_MIN } from '@ab/shared';
import { t } from '../../lib/i18n/i18n';
import { AccountCard } from '../AccountCard';
import { passwordInput } from '../AccountField';
import { usePasswordSection } from './use-password-section';

const hint = t.account.password.hint.replace('{n}', String(DEFAULT_PASSWORD_MIN));
const fresh = { autoComplete: 'new-password', textContentType: 'newPassword' } as const;

/** R-ACC-04: the session stays signed in after a password change. */
export function PasswordSection() {
  const { form, notice, messages } = usePasswordSection();
  return (
    <AccountCard title={t.account.password.title} notice={notice}>
      <form.AppForm>
        <form.FormFrame
          submitLabel={t.account.save}
          busyLabel={t.account.saving}
          variant="secondary"
          accessibilityLabel={`${t.account.save} — ${t.account.password.title}`}
          messages={t.account.errors}
          changesOnly
        >
          <form.AppField name="current_password">
            {(f) => (
              <f.TextField {...passwordInput(t.account.currentPassword)} messages={messages} />
            )}
          </form.AppField>
          <form.AppField name="new_password">
            {(f) => (
              <f.TextField
                {...passwordInput(t.account.password.new)}
                {...fresh}
                hint={hint}
                messages={messages}
              />
            )}
          </form.AppField>
          <form.AppField name="confirm">
            {(f) => (
              <f.TextField
                {...passwordInput(t.account.password.confirm)}
                {...fresh}
                messages={messages}
              />
            )}
          </form.AppField>
        </form.FormFrame>
      </form.AppForm>
    </AccountCard>
  );
}

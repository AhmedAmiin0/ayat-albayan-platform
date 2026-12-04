import { t } from '@ab/web-kit';
import { AccountSection } from '@/features/people/account/sections/AccountSection';
import type { SectionProps } from '@/features/people/account/sections/section-props';
import { usePasswordSection } from './use-password-section';

/** R-ACC-04: a new password (typed twice) for the current one; this session stays signed in. */
export function PasswordSection(props: Pick<SectionProps, 'onDone'>) {
  const { form, fields } = usePasswordSection(props);
  return (
    <AccountSection title={t.account.password.title}>
      <form.AppForm>
        <form.FormFrame
          submitLabel={t.account.save}
          busyLabel={t.account.saving}
          variant="secondary"
          messages={t.account.errors}
        >
          <form.AppField name="current_password">
            {(f) => <f.TextField {...fields.current} />}
          </form.AppField>
          <form.AppField name="new_password">
            {(f) => <f.TextField {...fields.next} />}
          </form.AppField>
          <form.AppField name="confirm">{(f) => <f.TextField {...fields.confirm} />}</form.AppField>
        </form.FormFrame>
      </form.AppForm>
    </AccountSection>
  );
}

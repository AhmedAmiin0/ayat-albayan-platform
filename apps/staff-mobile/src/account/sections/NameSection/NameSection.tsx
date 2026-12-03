import { ACCOUNT_NAME_MAX, ACCOUNT_NAME_MIN } from '@ab/shared';
import { t, AccountCard } from '@ab/mobile-kit';
import type { NameSectionProps } from './NameSection.types';
import { useNameSection } from './use-name-section';

const hint = t.account.name.hint
  .replace('{min}', String(ACCOUNT_NAME_MIN))
  .replace('{max}', String(ACCOUNT_NAME_MAX));

/** R-ACC-02: the login's own name; no password needed. */
export function NameSection(props: NameSectionProps) {
  const { form, notice } = useNameSection(props);
  return (
    <AccountCard title={t.account.name.title} notice={notice}>
      <form.AppForm>
        <form.FormFrame
          submitLabel={t.account.save}
          busyLabel={t.account.saving}
          variant="secondary"
          accessibilityLabel={`${t.account.save} — ${t.account.name.title}`}
          messages={t.account.errors}
          changesOnly
        >
          <form.AppField name="full_name">
            {(f) => (
              <f.TextField
                label={t.account.name.label}
                hint={hint}
                messages={t.account.errors}
                autoComplete="name"
                textContentType="name"
                maxLength={ACCOUNT_NAME_MAX + 20}
              />
            )}
          </form.AppField>
        </form.FormFrame>
      </form.AppForm>
    </AccountCard>
  );
}

import { ACCOUNT_NAME_MAX, ACCOUNT_NAME_MIN } from '@ab/shared';
import { t } from '@ab/web-kit';
import { AccountSection } from '@/features/people/account/sections/AccountSection';
import type { SectionProps } from '@/features/people/account/sections/section-props';
import { useNameSection } from './use-name-section';

const N = t.account.name;
const HINT = N.hint
  .replace('{min}', String(ACCOUNT_NAME_MIN))
  .replace('{max}', String(ACCOUNT_NAME_MAX));

/** R-ACC-02: the user's own full name (no password needed). */
export function NameSection(props: SectionProps) {
  const form = useNameSection(props);
  return (
    <AccountSection title={N.title}>
      <form.AppForm>
        <form.FormFrame
          submitLabel={t.account.save}
          busyLabel={t.account.saving}
          variant="secondary"
          messages={t.account.errors}
          changesOnly
        >
          <form.AppField name="full_name">
            {(f) => (
              <f.TextField
                label={N.label}
                hint={HINT}
                required
                messages={t.account.errors}
                autoComplete="name"
                maxLength={ACCOUNT_NAME_MAX + 20}
              />
            )}
          </form.AppField>
        </form.FormFrame>
      </form.AppForm>
    </AccountSection>
  );
}

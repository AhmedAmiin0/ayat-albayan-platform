import { Button, FormAlert, NuqtaGlyph, TabPanel, Tabs, Toast, t } from '@ab/web-kit';
import { AccountHead } from '@/features/people/account/AccountHead';
import { AccountAppearance } from '@/features/people/account/sections/AccountAppearance';
import { AvatarSection } from '@/features/people/account/sections/AvatarSection';
import { EmailSection } from '@/features/people/account/sections/EmailSection';
import { McpSection } from '@/features/people/account/sections/McpSection';
import { NameSection } from '@/features/people/account/sections/NameSection';
import { PasswordSection } from '@/features/people/account/sections/PasswordSection';
import { PhoneSection } from '@/features/people/account/sections/PhoneSection';
import { AccountSkeleton } from './AccountSkeleton';
import type { AccountPageProps } from './AccountPage.types';
import { ACCOUNT_TABS_ID } from './account-tabs';
import { useAccountPage } from './use-account-page';

/** R-ACC-01..05: the name and number families see stay with the administration. */
export function AccountPage(props: AccountPageProps) {
  const v = useAccountPage(props);
  const data = v.shownProfile;
  return (
    <>
      <AccountHead profile={v.profile.data} />
      {/* A note, not an alert: hollow nuqta, the sentence in ONE span (docs/07 §14.2). */}
      <p className="mt-4 mb-4 flex max-w-[70ch] items-start gap-2 text-sm text-ink-2">
        <NuqtaGlyph shape="hollow" className="mt-1.5 text-ink-3" />
        <span className="text-pretty">{t.account.adminManagedHint}</span>
      </p>
      <Tabs
        label={t.account.tabs.label}
        tabs={v.tabs}
        value={props.tab}
        onChange={props.onTab}
        idPrefix={ACCOUNT_TABS_ID}
      />
      <TabPanel idPrefix={ACCOUNT_TABS_ID} value={props.tab}>
        {v.panel === 'loading' && <AccountSkeleton />}
        {v.panel === 'error' && (
          <div className="grid max-w-[34rem] justify-items-start gap-3">
            <FormAlert>{t.account.loadError}</FormAlert>
            <Button
              type="button"
              variant="secondary"
              disabled={v.profile.isFetching}
              onClick={v.retry}
            >
              {t.account.retry}
            </Button>
          </div>
        )}
        {data && (
          <div>
            <AvatarSection profile={data} onDone={v.notify} />
            <NameSection key={`n-${data.full_name}`} profile={data} onDone={v.notify} />
            <PhoneSection key={`p-${data.phone_e164 ?? ''}`} profile={data} onDone={v.notify} />
            <EmailSection profile={data} onDone={v.notify} />
          </div>
        )}
        {v.panel === 'security' && <PasswordSection onDone={v.notify} />}
        {v.mcp && <McpSection key={v.profile.data?.id} />}
        {v.panel === 'appearance' && <AccountAppearance />}
      </TabPanel>
      {v.toast && <Toast message={v.toast} onDismiss={v.dismiss} />}
    </>
  );
}

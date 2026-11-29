import { TabPanel, Tabs, Toast, t } from '@ab/web-kit';
import { BlockSkeleton, LoadError } from '@/features/platform/google-sync/GoogleBlock';
import { GooglePanel } from './GooglePanel';
import { GOOGLE_TABS_ID } from './google-tabs';
import type { GoogleSectionProps } from './GoogleSection.types';
import { useGoogleSection } from './use-google-section';

/**
 * docs/24 §3: one way only, platform to Google, default off and dry run; the page h1 names it.
 * One card group per tab, so the page carries one list at a time (docs/66 §1).
 */
export function GoogleSection({ tab, onTab, onNote }: GoogleSectionProps) {
  const { status, oauth, tabs } = useGoogleSection();
  return (
    <div className="grid min-w-0 gap-4 border-t border-rule pt-4">
      <p className="max-w-prose text-xs text-ink-2">{t.googleSync.intro}</p>
      <Tabs
        label={t.googleSync.tabs.label}
        tabs={tabs}
        value={tab}
        onChange={onTab}
        idPrefix={GOOGLE_TABS_ID}
      />
      <TabPanel idPrefix={GOOGLE_TABS_ID} value={tab}>
        <div className="grid min-w-0 gap-4">
          {status.isPending && <BlockSkeleton rows={4} />}
          {status.isError && (
            <LoadError message={t.googleSync.loadError} onRetry={() => void status.refetch()} />
          )}
          {status.data && <GooglePanel tab={tab} status={status.data} onNote={onNote} />}
        </div>
      </TabPanel>
      {oauth.note && (
        <Toast message={oauth.note.message} tone={oauth.note.tone} onDismiss={oauth.clear} />
      )}
    </div>
  );
}

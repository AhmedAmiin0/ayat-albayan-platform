import { Link } from '@tanstack/react-router';
import { TabPanel, Tabs, Toast, t } from '@ab/web-kit';
import {
  INTEGRATIONS_PAGE_GROUPS,
  INTEGRATIONS_TABS_ID,
  IntegrationsPanel,
  integrationsTabOf,
  TAB_GROUPS,
} from '@/features/platform/integrations';
import { ModuleHead } from '@/features/platform/settings/pages/ModuleHead';
import type { IntegrationsPageProps } from './IntegrationsPage.types';
import { useIntegrationsPage } from './use-integrations-page';

/**
 * docs/26b §3: messaging groups moved to communications (docs/23 phase 6). One section per tab
 * (docs/66 §1); the drafts and the one save cover every tab, so a switch keeps the edits.
 */
export function IntegrationsPage({ tab, onTab, renderGuard }: IntegrationsPageProps) {
  const { note, setNote, clearNote, drafts, dirtyNames, tabs } = useIntegrationsPage();
  return (
    <>
      <ModuleHead title={t.integrations.title} />
      <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink-2">
        <span>{t.communicationsHub.movedToComms}</span>
        <Link
          to="/admin/settings/communications"
          search={{ tab: 'safety' }}
          className="inline-flex min-h-11 items-center font-semibold text-lapis underline underline-offset-4 sm:min-h-0"
        >
          {t.communicationsHub.movedToCommsLink}
        </Link>
      </p>
      <div className="flex min-w-0 flex-col gap-4 shell:flex-row">
        <Tabs
          label={t.integrations.tabs.label}
          tabs={tabs}
          value={tab}
          onChange={onTab}
          orientation="vertical"
          idPrefix={INTEGRATIONS_TABS_ID}
        />
        <TabPanel idPrefix={INTEGRATIONS_TABS_ID} value={tab}>
          {/* Kept for the region's accessible name but visually hidden. */}
          <div className="[&>section>h2]:sr-only">
            <IntegrationsPanel
              query=""
              onSaved={setNote}
              groups={INTEGRATIONS_PAGE_GROUPS}
              shown={TAB_GROUPS[tab]}
              onReveal={(group) => onTab(integrationsTabOf(group))}
              drafts={drafts}
            />
          </div>
        </TabPanel>
      </div>
      {renderGuard?.(dirtyNames)}
      {note && <Toast message={note} onDismiss={clearNote} />}
    </>
  );
}

import { Button, Icon, TabPanel, Tabs, t } from '@ab/web-kit';
import { TAB_IDS, TAB_PAGE } from './settings-tabs.helpers';
import type { SettingsTabsProps } from './SettingsTabs.types';
import { useSettingsTabs } from './use-settings-tabs';

/** The tab row with the open tab's «new» button at its end, then that tab's page. */
export function SettingsTabs(props: SettingsTabsProps) {
  const row = useSettingsTabs(props);
  const TabPage = TAB_PAGE[row.open];
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2 border-b border-rule">
        <Tabs
          label={t.hr.settingsPage.tabsLabel}
          tabs={row.tabs}
          value={row.open}
          onChange={row.pick}
          idPrefix={TAB_IDS}
          className="mb-0 min-w-0 border-b-0"
        />
        {row.addLabel !== undefined && (
          <Button size="sm" className="mb-2" onClick={row.startAdding}>
            <Icon name="plus" />
            {row.addLabel}
          </Button>
        )}
      </div>
      <TabPanel idPrefix={TAB_IDS} value={row.open}>
        <TabPage settings={props.settings} adding={row.adding} onAdded={row.stopAdding} />
      </TabPanel>
    </>
  );
}

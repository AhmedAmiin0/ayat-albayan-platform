import { QueryState, t } from '@ab/web-kit';
import type { HrSettingsPageProps } from './HrSettingsPage.types';
import { SettingsTabs } from './SettingsTabs';
import { useHrSettingsPage } from './use-hr-settings-page';

/** /admin/settings/hr (docs/81 §1, §2): it opens while every part is off. */
export function HrSettingsPage({ head, tab, onTab }: HrSettingsPageProps) {
  const { view } = useHrSettingsPage();
  return (
    <>
      {head}
      <QueryState query={view} rows={6} errorText={t.hr.settingsPage.loadError}>
        {(settings) => <SettingsTabs settings={settings} tab={tab} onTab={onTab} />}
      </QueryState>
    </>
  );
}

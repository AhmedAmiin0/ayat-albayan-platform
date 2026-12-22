import { FilterPills, SwitchRow, t } from '@ab/mobile-kit';
import type { ListSettingsProps } from './ListSettings.types';

/** The list's own settings: preview as another role, and taking new chats or not. */
export function ListSettings({ settings }: ListSettingsProps) {
  return (
    <>
      {settings.preview ? (
        <FilterPills
          items={settings.preview.views}
          value={settings.preview.value}
          onChange={settings.preview.pick}
          accessibilityLabel={t.crm.inbox.preview.label}
          role="radiogroup"
          wrap
        />
      ) : null}
      {settings.availability ? (
        <SwitchRow
          label={t.crm.inbox.actions.available}
          value={settings.availability.value}
          disabled={settings.availability.busy}
          onChange={settings.availability.change}
          testID="crm-available"
        />
      ) : null}
    </>
  );
}

import { useQueryClient } from '@tanstack/react-query';
import { t, usePermissions } from '@ab/web-kit';
import { hrSettings, hrWrites } from '@/features/people/staff/api';
import { useSwitchSaves } from '@/features/people/staff/settings/use-switch-saves';
import type { PartsTabProps, PartSwitches } from './PartsTab.types';

/** The module's switch and the two lists of parts. */
export function usePartsTab({ settings }: PartsTabProps) {
  const client = useQueryClient();
  const { can } = usePermissions();
  const { shown, press, errorOf } = useSwitchSaves(hrWrites.setPart, (view) =>
    client.setQueryData(hrSettings.queryKey, view),
  );
  const switches: PartSwitches = {
    canWrite: can('settings.write'),
    shown,
    errorOf,
    toggle: (part, on) => press({ id: part, on, input: { part, on } }),
  };
  return {
    words: t.hr.settingsPage.alone,
    switches,
    mastered: settings.parts.filter((part) => part.mastered),
    alone: settings.parts.filter((part) => !part.mastered),
  };
}

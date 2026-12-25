import type { HrSwitch } from '@ab/settings';
import { useQueryClient } from '@tanstack/react-query';
import { t, usePermissions } from '@ab/web-kit';
import { hrErrorText, hrSettings, hrWrites, useHrWrite } from '@/features/people/staff/api';
import type { PartsTabProps, PartSwitches } from './PartsTab.types';

/** The two lists of switches: one save at a time, shown at once, taken back if refused. */
export function usePartsTab({ settings }: PartsTabProps) {
  const client = useQueryClient();
  const { can } = usePermissions();
  const save = useHrWrite(hrWrites.setPart, (view) =>
    client.setQueryData(hrSettings.queryKey, view),
  );
  const isSaving = (part: HrSwitch) => save.isPending && save.variables.part === part;
  const switches: PartSwitches = {
    canWrite: can('settings.write'),
    shown: (part, stored) => (isSaving(part) ? save.variables?.on === true : stored),
    toggle: (part, on) => {
      if (!save.isPending) save.mutate({ part, on });
    },
  };
  return {
    words: t.hr.settingsPage.alone,
    switches,
    error: hrErrorText(save.error),
    mastered: settings.parts.filter((part) => part.mastered),
    alone: settings.parts.filter((part) => !part.mastered),
  };
}

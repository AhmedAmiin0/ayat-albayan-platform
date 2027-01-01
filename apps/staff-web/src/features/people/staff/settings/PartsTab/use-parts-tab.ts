import type { HrSwitch } from '@ab/settings';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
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
  const [asked, setAsked] = useState<HrSwitch | null>(null);
  const save = (part: HrSwitch, on: boolean) => press({ id: part, on, input: { part, on } });
  const switches: PartSwitches = {
    canWrite: can('settings.write'),
    shown,
    errorOf,
    toggle: (part, on) => (on ? setAsked(part) : save(part, false)),
  };
  return {
    words: t.hr.settingsPage.alone,
    switches,
    /** The switch that waits for a yes. */
    asked,
    onYes: () => {
      if (asked !== null) save(asked, true);
      setAsked(null);
    },
    onNo: () => setAsked(null),
    mastered: settings.parts.filter((part) => part.mastered),
    alone: settings.parts.filter((part) => !part.mastered),
  };
}

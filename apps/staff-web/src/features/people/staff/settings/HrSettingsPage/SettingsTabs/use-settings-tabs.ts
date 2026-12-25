import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { t, usePermissions } from '@ab/web-kit';
import { departments, paperKinds } from '@/features/people/staff/api';
import { HR_TABS, type HrTab } from '@/features/people/staff/settings/hr-tabs.schemas';
import { staffFileWorks, TAB_ADD, TAB_PAGE } from './settings-tabs.helpers';
import type { SettingsTabsProps } from './SettingsTabs.types';

/** The tabs of the parts that work, their counts, and the «new» button of the open one. */
export function useSettingsTabs({ settings, tab, onTab }: SettingsTabsProps) {
  const [adding, setAdding] = useState(false);
  const { can } = usePermissions();
  const enabled = staffFileWorks(settings);
  const kinds = useQuery({ ...paperKinds, enabled });
  const groups = useQuery({ ...departments, enabled });
  const counts: Record<HrTab, number | undefined> = {
    parts: undefined,
    papers: kinds.data?.items.length,
    departments: groups.data?.items.length,
  };
  const shown = HR_TABS.filter((value) => value === 'parts' || enabled);
  const open = shown.find((value) => value === tab) ?? 'parts';
  const add = TAB_ADD[open];
  return {
    open,
    TabPage: TAB_PAGE[open],
    tabs: shown.map((value) => ({
      value,
      label: t.hr.settingsPage.tabs[value],
      count: counts[value],
    })),
    addLabel: add && can(add.right) ? add.label : undefined,
    adding,
    startAdding: () => setAdding(true),
    stopAdding: () => setAdding(false),
    pick: (next: HrTab) => {
      setAdding(false);
      onTab(next);
    },
  };
}

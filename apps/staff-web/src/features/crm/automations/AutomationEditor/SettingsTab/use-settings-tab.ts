import type { AutomationDraft } from '@ab/shared';
import type { ChangeEvent } from 'react';
import { useNumberOptions } from '@/features/crm/automations/api';
import type { SettingsTabProps } from './SettingsTab.types';

export function useSettingsTab({ draft: d }: SettingsTabProps) {
  const draft = d.draft;
  const set = (over: Partial<AutomationDraft>) => {
    if (draft !== null) d.change({ ...draft, ...over });
  };
  return {
    draft,
    setName: (e: ChangeEvent<HTMLInputElement>) => set({ name: e.target.value }),
    setTrigger: (trigger: AutomationDraft['trigger']) => set({ trigger }),
    numbers: useNumberOptions(),
    setSender: (id: string) => set({ sender_key: id === '' ? null : id }),
    setOnce: (once: boolean) => set({ once }),
    setFamilies: (include: boolean) => set({ include_families: include }),
  };
}

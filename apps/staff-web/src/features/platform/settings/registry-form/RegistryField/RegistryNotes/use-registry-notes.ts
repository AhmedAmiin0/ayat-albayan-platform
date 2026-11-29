import { useSettingsView } from '@/components/settings/settings-view';
import type { RegistryNotesProps } from './RegistryNotes.types';

export function useRegistryNotes({ settingKey }: RegistryNotesProps) {
  return useSettingsView().meta[settingKey];
}

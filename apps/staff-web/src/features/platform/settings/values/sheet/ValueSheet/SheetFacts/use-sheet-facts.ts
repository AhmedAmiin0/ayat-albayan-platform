import { useClock, t } from '@ab/web-kit';
import { defaultForm, isModified } from '@/features/platform/settings/registry-form/row-form';
import { lastChangeText } from '@/features/platform/settings/values/cells/InfoCells';
import { defaultText } from '@/features/platform/settings/values/lib/value-format';
import { useValues } from '@/features/platform/settings/values/values-context';
import type { SheetFactsProps } from './SheetFacts.types';

const v = t.settingsValues;

export function useSheetFacts({ settingKey, editable }: SheetFactsProps) {
  const api = useValues();
  const clock = useClock();
  return {
    defaultLine: v.sheet.default.replace('{value}', defaultText(settingKey)),
    lastLine: v.sheet.last.replace('{value}', lastChangeText(api.meta[settingKey], clock)),
    canReset: editable && isModified(settingKey, api.settings),
    reset: () => api.drafts.put(settingKey, defaultForm(settingKey)),
  };
}

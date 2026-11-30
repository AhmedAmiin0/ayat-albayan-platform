import { boundsText, valueText } from '@/features/platform/settings/values/lib/value-format';
import { useValues } from '@/features/platform/settings/values/values-context';
import type { SheetValueProps } from './SheetValue.types';

export function useSheetValue({ settingKey }: SheetValueProps) {
  const api = useValues();
  return {
    text: valueText(settingKey, api.settings[settingKey]),
    bounds: boundsText(settingKey),
  };
}

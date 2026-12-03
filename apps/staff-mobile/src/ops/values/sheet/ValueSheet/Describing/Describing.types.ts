import type { SettingKey } from '@ab/settings';
import type { SheetDescription } from '@/ops/values/hooks/use-description-editor';

export interface DescribingProps {
  valueKey: SettingKey;
  description: SheetDescription;
  onDone: (message: string) => void;
  onCancel: () => void;
}

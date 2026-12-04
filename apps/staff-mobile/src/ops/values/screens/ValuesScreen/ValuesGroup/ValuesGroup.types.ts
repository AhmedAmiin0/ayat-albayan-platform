import type { AcademySettings, SettingKey } from '@ab/settings';
import type { Chip } from '@/ops/values/screens/ValuesScreen/ValuesScreen.types';

export interface ValuesGroupProps {
  group: Chip;
  settings: AcademySettings | undefined;
  isError: boolean;
  onRetry: () => void;
  canWrite: boolean;
  onOpen: (key: SettingKey) => void;
}

import type { SettingKey, SettingMeta } from '@ab/settings';

export interface ValueSheetProps {
  valueKey: SettingKey;
  saved: unknown;
  canWrite: boolean;
  meta: SettingMeta | undefined;
  onSaved: () => void;
  onClose: () => void;
  /** A description was saved or restored: the screen shows the message (the toast line). */
  onDescribed?: (message: string) => void;
}

import type { ConfigEntry } from '@ab/settings';
import type { DescribeTarget } from '@/features/platform/settings/values/description/describe-target';

export interface DescriptionEditorProps {
  target: DescribeTarget;
  entry: ConfigEntry;
  /** The Arabic text the field starts from. */
  start: string;
  onClose: () => void;
  onDone: (message: string) => void;
}

import type { ValueRow } from '@/features/platform/settings/values/lib/value-rows';
import type { RowEnv } from '@/features/platform/settings/values/rows/ValueRowView';
import type { Panels } from '@/features/platform/settings/values/ValuesBody/values-panels.types';

export interface ValuesContentProps {
  panels: Panels;
  caption: string;
  note?: string | undefined;
  rows: readonly ValueRow[];
  env: RowEnv;
  busy: boolean;
  onRetry: () => void;
  onRetryCustom: () => void;
  onClear: () => void;
}

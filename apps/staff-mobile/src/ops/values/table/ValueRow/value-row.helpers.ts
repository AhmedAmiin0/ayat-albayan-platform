import { t } from '@ab/mobile-kit';
import type { ValueRowProps } from './ValueRow.types';

/** The row's screen reader name: its edit action, or label and value; then «saving». */
export function rowName({
  label,
  value,
  editable,
  saving,
}: Omit<ValueRowProps, 'onPress'>): string {
  const name = editable
    ? t.mobileValues.edit.replace('{label}', label).replace('{value}', value)
    : `${label}: ${value}`;
  return saving ? `${name}${t.common.listSeparator}${t.settingsValues.saving}` : name;
}

import type { SettingMeta } from '@ab/settings';
import { t, type Clock } from '@ab/web-kit';
import { formatDateTime } from '@/features/sales/leads';

/** The last change with its time, and the person when the server knows them. */
export function changedLine(meta: SettingMeta, clock: Clock): string {
  const line = meta.updatedByName
    ? t.config.changedBy.replace('{name}', meta.updatedByName)
    : t.config.changed;
  return line.replace('{at}', formatDateTime(meta.updatedAt, clock));
}

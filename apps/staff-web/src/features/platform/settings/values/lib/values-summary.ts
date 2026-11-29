import { counted } from '@ab/core';
import { t } from '@ab/web-kit';

const v = t.settingsValues;

/** The head's count sentence; nothing until the counts are known. */
export function valuesHeadSummary(
  counts: { total: number; modified: number; public: number } | undefined,
): string | undefined {
  if (!counts) return undefined;
  return v.summary
    .replace('{total}', counted(v.count, counts.total))
    .replace('{modified}', String(counts.modified))
    .replace('{public}', String(counts.public));
}

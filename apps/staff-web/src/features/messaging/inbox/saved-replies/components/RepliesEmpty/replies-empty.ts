import { t } from '@ab/web-kit';
import type { EmptyState } from './RepliesEmpty.types';

export function emptyText(picker: EmptyState): string {
  if (picker.failed) return t.savedReplies.loadError;
  if (picker.loading) return t.common.loading;
  if (picker.query) return t.savedReplies.noMatch;
  return picker.tab === 'shared' || picker.bySlash
    ? t.savedReplies.emptyShared
    : t.savedReplies.emptyMine;
}

/** The «/» hint shows only on a settled, button-opened list. */
export const showsHint = (picker: EmptyState): boolean =>
  !picker.failed && !picker.loading && !picker.bySlash;

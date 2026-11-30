import { t } from '@ab/mobile-kit';

/** The «/» list's line when no row shows: the read failed, is on its way, or found nothing. */
export function slashNote(state: { failed: boolean; loading: boolean; search: string }): string {
  if (state.failed) return t.savedReplies.loadError;
  if (state.loading) return t.common.loading;
  return state.search ? t.savedReplies.noMatch : t.savedReplies.emptyShared;
}

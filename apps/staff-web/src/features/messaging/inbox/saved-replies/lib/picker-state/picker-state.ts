import type { SavedReply } from '@ab/shared';
import { filterReplies, matchReplies, slashQuery, slashStart } from '@/features/messaging/inbox/saved-replies/lib/filter';
import type { ListView, OpenInput } from './picker-state.types';

export const slashOf = (text: string, enabled: boolean): string | null =>
  enabled ? slashQuery(text) : null;

/** Esc on a slash trigger keeps it closed until a new slash starts. */
export function openState(input: OpenInput): { open: boolean; bySlash: boolean } {
  const slashOpen = input.slash !== null && input.dismissedAt !== slashStart(input.text);
  const open = input.enabled && (input.manual || slashOpen);
  return { open, bySlash: open && !input.manual };
}

/** After «/» both tabs' matches (as WhatsApp), else this tab's; in served order. */
export function shownReplies(all: readonly SavedReply[], view: ListView) {
  return view.bySlash
    ? { list: matchReplies(all, view.slash ?? ''), query: view.slash ?? '' }
    : { list: filterReplies(all, { scope: view.tab, query: view.search }), query: view.search };
}

export const dismissMark = (slash: string | null, text: string): number | null =>
  slash === null ? null : slashStart(text);

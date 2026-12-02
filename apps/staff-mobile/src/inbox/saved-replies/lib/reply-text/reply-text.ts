import type { SavedReply, SavedReplyScope } from '@ab/shared';
import { matchesQuery } from '@ab/core';
import { t } from '@ab/mobile-kit';

/**
 * One tab's replies whose title or body holds the search (Arabic letter variants and case ignored),
 * in the served order.
 */
export function filterReplies(
  list: readonly SavedReply[],
  input: { scope: SavedReplyScope; query: string },
): SavedReply[] {
  return list.filter(
    (r) => r.scope === input.scope && matchesQuery(`${r.title} ${r.body}`, input.query),
  );
}

/**
 * Did this keystroke type «/» at the start of an empty box or of a new line? Its index then (the
 * «/» the pick replaces), else null. A «/» inside a word or a pasted text never opens the picker.
 */
export function slashAt(prev: string, next: string): number | null {
  if (next !== `${prev}/`) return null;
  return prev === '' || prev.endsWith('\n') ? prev.length : null;
}

/**
 * The composer's text after a pick: the «/» (and anything typed after it) replaced by the reply;
 * from the button, the reply after what is already typed, on its own line.
 */
export function filledText(input: { text: string; reply: string; slash: number | null }): string {
  const { text, reply, slash } = input;
  if (slash !== null && text[slash] === '/') return `${text.slice(0, slash)}${reply}`;
  if (!text.trim()) return reply;
  return `${text.replace(/\s+$/, '')}\n${reply}`;
}

/**
 * What the docked list searches (as WhatsApp): the text after the open «/» at
 * `slash`; null once that «/» is deleted (or sent) or the search runs onto a new line.
 */
export function slashSearch(text: string, slash: number | null): string | null {
  if (slash === null || text[slash] !== '/') return null;
  const query = text.slice(slash + 1);
  return query.includes('\n') ? null : query;
}

/** The «/» list: both tabs in one list, as WhatsApp, the served order kept. */
export function matchReplies(list: readonly SavedReply[], query: string): SavedReply[] {
  return [...filterReplies(list, { scope: 'shared', query }), ...filterReplies(list, { scope: 'mine', query })];
}

/** The empty list's line: no match for a search, else the open tab's own line. */
export function emptyLine(query: string, scope: SavedReplyScope): string {
  if (query) return t.savedReplies.noMatch;
  return scope === 'shared' ? t.savedReplies.emptyShared : t.savedReplies.emptyMine;
}

/** The manage list's state from its query: the failure wins over the first load. */
export function loadState(q: {
  isError: boolean;
  isPending: boolean;
}): 'failed' | 'loading' | 'ready' {
  if (q.isError) return 'failed';
  return q.isPending ? 'loading' : 'ready';
}

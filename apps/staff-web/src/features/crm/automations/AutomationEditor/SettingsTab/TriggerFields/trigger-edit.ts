import type { AutomationTrigger } from '@ab/shared';

type Match = Extract<AutomationTrigger, { kind: 'message' }>['match'];

/** Words typed as one line, split on Arabic or Latin commas; at most ten. */
export const splitWords = (line: string): string[] =>
  line
    .split(/[,،]/u)
    .map((word) => word.trim())
    .filter((word) => word !== '')
    .slice(0, 10);

export function matchOf(kind: string): Match {
  if (kind === 'has_word') return { kind: 'has_word', words: [] };
  return kind === 'first_ever' ? { kind: 'first_ever' } : { kind: 'any' };
}

/** A fresh start of the picked kind; the two not built yet stay unpicked (null). */
export function triggerOfKind(kind: string): AutomationTrigger | null {
  if (kind === 'tag_added') return { kind: 'tag_added', tag_id: '' };
  return kind === 'message' ? { kind: 'message', match: { kind: 'any' } } : null;
}

/** The words of a «has_word» start as one line; null for any other start. */
export const wordsOf = (trigger: AutomationTrigger | null): string | null =>
  trigger?.kind === 'message' && trigger.match.kind === 'has_word'
    ? trigger.match.words.join('، ')
    : null;

export const tagOf = (trigger: AutomationTrigger | null): string | null =>
  trigger?.kind === 'tag_added' ? trigger.tag_id : null;

export const matchKindOf = (trigger: AutomationTrigger | null): string | null =>
  trigger?.kind === 'message' ? trigger.match.kind : null;

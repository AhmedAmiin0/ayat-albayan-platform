import { t } from '@ab/mobile-kit';
import { nameOf, needsTypedWord, ruleErrorText } from '@/ops/notif-rules/lib/rule-words';
import type { FailureOutcome, RuleKey, ToggleFailure } from './toggle-outcome.types';

/** The line announced after a save: the row's name, switched on or off. */
export function savedLine(key: RuleKey, enabled: boolean): string {
  const r = t.mobileNotificationRules;
  const words = enabled ? r.savedOn : r.savedOff;
  return words.replace('{name}', nameOf(key) ?? key);
}

const typedSheetOpen = ({ ask, key }: ToggleFailure): boolean =>
  ask?.kind === 'typed' && ask.key === key;

/**
 * The API knows the row is essential even when this build did not: an untyped save that gets
 * 428 opens the typed sheet with no error. Any other failure shows its error and closes the
 * question, unless the typed sheet of this row is open (its word was wrong; it stays).
 */
export function afterFailure(input: ToggleFailure): FailureOutcome {
  const askForWord = needsTypedWord(input.failure) && input.confirmText === undefined;
  if (askForWord) return { ask: { key: input.key, kind: 'typed' }, error: null };
  return {
    ask: typedSheetOpen(input) ? 'keep' : null,
    error: ruleErrorText(input.failure),
  };
}

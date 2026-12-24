import type { TurnKind } from './waiting.schemas';
import type { Turn } from './waiting.types';

/**
 * Nothing pairs a man and a girl by itself. While the academy allows such a pair a person is asked
 * first; while the rule is on there is no turn at all (null).
 */
export function turnKind(suitsTeacher: boolean, isRuleOn: boolean): TurnKind | null {
  if (suitsTeacher) return 'offered';
  return isRuleOn ? null : 'asked';
}

/** The turns of a list in its own order; whoever has none is left out. */
export function turnsOf(
  list: readonly { id: string; suitsTeacher: boolean }[],
  isRuleOn: boolean,
): Turn[] {
  return list.flatMap(({ id, suitsTeacher }) => {
    const kind = turnKind(suitsTeacher, isRuleOn);
    return kind === null ? [] : [{ id, kind }];
  });
}

/**
 * One more question on the page of the rule, kept in a settings row of its own and saved in the
 * same write. The part of the academy that asks it provides it; without one the page has none.
 */
export interface SecondQuestion {
  key: string;
  read(stored: unknown): number;
  /** A looser answer needs the second yes too. */
  isLooser(from: number, to: number): boolean;
}

export const GENDER_RULE_SECOND = Symbol('GENDER_RULE_SECOND');

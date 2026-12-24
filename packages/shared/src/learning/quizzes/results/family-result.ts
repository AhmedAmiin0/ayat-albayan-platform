import type { FamilyResult, ResultShow } from './results.schemas';
import type { FamilyRules, StaffResult } from './results.types';

const NUMBER_HIDDEN = { points: null, out_of: null };

const PARTS: Readonly<Record<ResultShow, (result: StaffResult) => Omit<FamilyResult, 'passed'>>> = {
  word: ({ grade }) => ({ grade, ...NUMBER_HIDDEN }),
  number: ({ points, out_of }) => ({ grade: null, points, out_of }),
  both: ({ grade, points, out_of }) => ({ grade, points, out_of }),
};

/** The pass mark is for staff: a family reads it only where the scheme allows it. */
export const familyResult = (result: StaffResult, rules: FamilyRules): FamilyResult => ({
  ...PARTS[rules.show](result),
  passed: rules.fail_word_shown ? result.passed : null,
});

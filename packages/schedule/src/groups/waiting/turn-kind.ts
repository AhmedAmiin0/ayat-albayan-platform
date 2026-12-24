import { GENDERS, type Gender } from '@ab/catalog';
import { z } from 'zod';
import type { TurnKind } from './waiting.schemas';

interface Pair {
  teacher: Gender;
  child: Gender | null;
  isRuleOn: boolean;
}

const genderSchema = z.enum(GENDERS);

/** The children a teacher may get without a person choosing it, whatever the setting says. */
const PAIRED_BY_ITSELF = z
  .record(genderSchema, z.array(genderSchema).readonly())
  .readonly()
  .decode({ female: ['female', 'male'], male: ['male'] });

/**
 * While the academy allows a man and a girl a person is asked first; while the rule is on there is
 * no turn at all (null). There is none either for a child whose gender nobody wrote down.
 */
export function turnKind({ teacher, child, isRuleOn }: Pair): TurnKind | null {
  if (child === null) return null;
  const orAsked = isRuleOn ? null : 'asked';
  return PAIRED_BY_ITSELF[teacher].includes(child) ? 'offered' : orAsked;
}

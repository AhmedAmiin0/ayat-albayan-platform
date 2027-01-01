import { GENDER_RULE_REFUSED, genderRefusalSchema, type ManIn, manInSchema } from '@ab/settings';
import { z } from 'zod';
import { ApiError, apiErrorCode } from '../../../core/http';

/** The API refused a new pair of a man and a girl; the screens say it with `genderRule`. */
export const isGenderRefusal = (error: unknown): boolean =>
  apiErrorCode(error) === GENDER_RULE_REFUSED;

const refusalWordSchema = z.enum(['genderRefused', 'genderRefusedLessons']);
const WORD_OF_PLACE = z
  .record(manInSchema, refusalWordSchema)
  .readonly()
  .decode({ file: 'genderRefused', lessons: 'genderRefusedLessons' });

const manIn = (error: unknown): ManIn | undefined => {
  const body = error instanceof ApiError ? error.body : undefined;
  return genderRefusalSchema.safeParse(body).data?.man_in;
};

/** The man stands in the student's file; an older API does not say where. */
export const isManInFile = (error: unknown): boolean => manIn(error) === 'file';

/** What to do before a student's gender can become a girl's: the key of its text. */
export const genderRefusalWord = (error: unknown): z.infer<typeof refusalWordSchema> =>
  WORD_OF_PLACE[manIn(error) ?? 'file'];

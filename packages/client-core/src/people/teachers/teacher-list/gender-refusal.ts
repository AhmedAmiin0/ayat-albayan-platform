import { apiErrorCode } from '../../../core/http';

/** The API refused a new pair of a man and a girl; the screens say it with `genderRule`. */
export const isGenderRefusal = (error: unknown): boolean => apiErrorCode(error) === 'gender_rule';

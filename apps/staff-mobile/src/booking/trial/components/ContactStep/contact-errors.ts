import { phoneProblem } from '@/booking/trial/lib/draft';

/** A required answer shows its error only after Next was pressed. */
export const isMissing = (text: string, tried: boolean): boolean => tried && !text.trim();

/** A typed number is checked at once; an empty one only after Next was pressed. */
export function shownPhoneProblem(phone: string, tried: boolean): ReturnType<typeof phoneProblem> {
  const asked = tried || phone.trim() !== '';
  return asked ? phoneProblem(phone) : null;
}

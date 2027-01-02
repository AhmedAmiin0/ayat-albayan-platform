import { placeErrorText } from './student-place';
import type { PlaceErrorTexts, StudentPlaceView } from './student-place.types';

interface RefusalTexts extends Omit<PlaceErrorTexts, 'scope'> {
  /** When the lessons and the package could not be read, and the answer says no more. */
  previewFallback: string;
}

type Refused = Pick<StudentPlaceView, 'scope' | 'error' | 'previewError'>;

/** What the form says of a refused save and of a preview that failed; null for none. */
export function placeRefusals(
  place: Refused,
  { previewFallback, ...texts }: RefusalTexts,
): Record<'error' | 'previewError', string | null> {
  const textOf = (error: unknown, fallback: string): string | null =>
    error ? placeErrorText(error, { ...texts, scope: place.scope, fallback }) : null;
  return {
    error: textOf(place.error, texts.fallback),
    previewError: textOf(place.previewError, previewFallback),
  };
}

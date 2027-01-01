import type { WordLocator } from '@ab/shared';
import type { VerseMarking } from '@ab/web-kit/classroom/room/books/typed/TypedVerse/TypedVerse.types';

export interface VerseWordProps {
  marking: VerseMarking | null;
  at: WordLocator;
  text: string;
}

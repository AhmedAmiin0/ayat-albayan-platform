import type { TypedPageItem } from '@ab/shared';
import type { VerseMarking } from '@ab/web-kit/classroom/room/books/typed/TypedVerse';

export interface TypedItemsProps {
  items: readonly TypedPageItem[];
  marking: VerseMarking | null;
}

import { TypedItems } from '@ab/web-kit/classroom/room/books/typed/TypedItems';
import { TypedSource } from '@ab/web-kit/classroom/room/books/typed/TypedSource';
import type { TypedTextProps } from './TypedText.types';

/**
 * A whole typed book to read through, as the room shows it but without marks: the admin
 * proofreads it here before switching it on (docs/74 Phase 2).
 */
export function TypedText({ book }: TypedTextProps) {
  const items = book.chapters.flatMap((chapter, i) => [
    { k: 'heading' as const, chapter: i, title: chapter.title },
    ...chapter.verses.map((v) => ({ k: 'verse' as const, ...v })),
  ]);
  return (
    <article data-testid="typed-text" className="flex flex-col gap-4">
      <TypedItems items={items} marking={null} />
      <TypedSource book={book} />
    </article>
  );
}

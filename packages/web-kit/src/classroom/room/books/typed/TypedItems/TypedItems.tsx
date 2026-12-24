import { TypedVerse } from '@ab/web-kit/classroom/room/books/typed/TypedVerse';
import type { TypedItemsProps } from './TypedItems.types';

/** A typed page's lines: each chapter heading as a section title, then its verses. */
export function TypedItems({ items, marking }: TypedItemsProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-3">
      {items.map((item) =>
        item.k === 'heading' ? (
          <h3
            key={`h${item.chapter}`}
            lang="ar"
            className="pt-2 text-center font-sans text-h3 font-bold text-ink"
          >
            {item.title}
          </h3>
        ) : (
          <TypedVerse key={`v${item.n}`} verse={item} marking={marking} />
        ),
      )}
    </div>
  );
}

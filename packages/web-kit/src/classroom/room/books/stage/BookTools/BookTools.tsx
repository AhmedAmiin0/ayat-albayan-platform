import { Button } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { cn } from '@ab/web-kit/lib/utils';
import { BookNoteField } from '@ab/web-kit/classroom/room/books/stage/BookNoteField';
import { BOOK_TOOL_SWATCH } from '@ab/web-kit/classroom/room/books/book-look';
import { BandColors } from './BandColors';
import { LetterSwitch } from './LetterSwitch';
import { StudentPerm } from './StudentPerm';
import type { BookToolsProps } from './BookTools.types';
import { useBookTools } from './use-book-tools';

/** One pressed tool at a time; the pressed one carries a border and weight, not colour alone. */
export function BookTools(props: BookToolsProps) {
  const b = useBookTools(props);
  if (b.tools.length === 0) return null;
  return (
    <section
      aria-labelledby={b.titleId}
      className="flex flex-col gap-2 rounded-lg border border-rule bg-page p-4"
    >
      <h2 id={b.titleId} className="text-sm font-bold text-ink">
        {t.bookRoom.tools.title}
      </h2>
      <div role="radiogroup" aria-labelledby={b.titleId} className="grid gap-2">
        {b.tools.map((tool) => (
          <Button
            key={tool}
            type="button"
            variant="secondary"
            role="radio"
            aria-checked={tool === b.picked}
            data-testid={`book-tool-${tool}`}
            className="min-h-11 justify-start font-normal aria-checked:border-2 aria-checked:border-lapis aria-checked:bg-lapis-wash aria-checked:font-semibold"
            onClick={() => props.pen.pick(tool)}
          >
            <span
              aria-hidden="true"
              className={cn('size-4 shrink-0 rounded-xs border-b-2', BOOK_TOOL_SWATCH[tool])}
            />
            {t.bookRoom.tools[tool]}
          </Button>
        ))}
      </div>
      {b.picked === 'highlight' && <BandColors pen={props.pen} />}
      {b.typed && <LetterSwitch pen={props.pen} />}
      <p className="text-2xs text-ink-3">{b.hint}</p>
      {b.typed && b.leads && <p className="text-2xs text-ink-3">{t.bookRoom.slideHint}</p>}
      {b.noteFor !== null && (
        <BookNoteField key={b.noteFor} room={props.room} pen={props.pen} id={b.noteFor} />
      )}
      <StudentPerm room={props.room} />
    </section>
  );
}

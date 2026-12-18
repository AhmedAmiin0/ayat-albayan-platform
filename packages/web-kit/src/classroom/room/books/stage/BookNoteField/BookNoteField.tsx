import { Button } from '@ab/web-kit/components/ui/form/Button';
import { Input } from '@ab/web-kit/components/ui/form/Input';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookNoteFieldProps } from './BookNoteField.types';
import { useBookNoteField } from './use-book-note-field';

export function BookNoteField(props: BookNoteFieldProps) {
  const n = useBookNoteField(props);
  return (
    <form className="grid gap-2" data-testid="book-note" onSubmit={n.save}>
      <label htmlFor={n.inputId} className="text-xs font-semibold text-ink">
        {t.bookRoom.note.label}
      </label>
      <Input
        id={n.inputId}
        maxLength={n.max}
        aria-describedby={n.hintId}
        value={n.text}
        onChange={(e) => n.setText(e.target.value)}
      />
      <p id={n.hintId} className="text-2xs text-ink-3">
        {t.bookRoom.note.hint}
      </p>
      <Button type="submit" variant="secondary" className="min-h-11 justify-self-start">
        {t.bookRoom.note.save}
      </Button>
    </form>
  );
}

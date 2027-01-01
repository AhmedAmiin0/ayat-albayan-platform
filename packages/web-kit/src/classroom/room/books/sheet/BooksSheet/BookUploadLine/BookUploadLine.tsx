import { FilePickButton } from '@ab/web-kit/lesson-files/FilePickButton';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookUploadLineProps } from './BookUploadLine.types';
import { useBookUploadLine } from './use-book-upload-line';

export function BookUploadLine(props: BookUploadLineProps) {
  const u = useBookUploadLine(props);
  return (
    <div className="grid gap-2 border-t border-rule pt-4" data-testid="books-upload">
      <FilePickButton
        label={t.bookRoom.upload.pick}
        accept="application/pdf"
        disabled={u.busy}
        onFile={u.pick}
      />
      {props.toLibrary && <p className="text-xs text-ink-2">{t.bookRoom.upload.toLibrary}</p>}
      <p role="status" className="text-xs text-ink-2 empty:hidden">
        {u.line}
      </p>
    </div>
  );
}

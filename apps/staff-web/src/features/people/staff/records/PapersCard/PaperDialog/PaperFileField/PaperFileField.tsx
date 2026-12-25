import { PAPER_MIMES } from '@ab/shared';
import { FilePickButton, Icon, t } from '@ab/web-kit';
import type { PaperFileFieldProps } from './PaperFileField.types';
import { usePaperFileField } from './use-paper-file-field';

/** The picture or PDF of a paper; what may be picked is said before anything is sent. */
export function PaperFileField({ file, error, onPick }: PaperFileFieldProps) {
  const { hintId } = usePaperFileField();
  return (
    <fieldset aria-describedby={hintId} className="grid min-w-0 justify-items-start gap-1.5">
      <legend className="mb-1.5 text-sm font-semibold">{t.hr.file.papers.form.file}</legend>
      <FilePickButton
        label={file ? t.hr.file.papers.form.pickOther : t.hr.file.papers.form.pick}
        accept={PAPER_MIMES.join(',')}
        onFile={onPick}
        glyph={<Icon name="paperclip" />}
      />
      {file && <bdi className="max-w-full text-sm font-medium wrap-anywhere">{file.name}</bdi>}
      <p id={hintId} className="text-xs text-ink-2">
        {t.hr.file.papers.form.fileHint}
      </p>
      {error !== undefined && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

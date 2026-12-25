import { PAPER_MIMES } from '@ab/shared';
import { useId } from 'react';
import { FilePickButton, Icon, t } from '@ab/web-kit';
import type { PaperFileFieldProps } from './PaperFileField.types';

const F = t.hr.file.papers.form;

/** The picture or PDF of a paper; what may be picked is said before anything is sent. */
export function PaperFileField({ file, error, onPick }: PaperFileFieldProps) {
  const id = useId();
  return (
    <fieldset aria-describedby={`${id}-hint`} className="grid min-w-0 justify-items-start gap-1.5">
      <legend className="mb-1.5 text-sm font-semibold">{F.file}</legend>
      <FilePickButton
        label={file ? F.pickOther : F.pick}
        accept={PAPER_MIMES.join(',')}
        onFile={onPick}
        glyph={<Icon name="paperclip" />}
      />
      {file && <bdi className="max-w-full text-sm font-medium wrap-anywhere">{file.name}</bdi>}
      <p id={`${id}-hint`} className="text-xs text-ink-2">
        {F.fileHint}
      </p>
      {error !== undefined && (
        <p role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

import { handOverPicked, PICK_BUTTON } from './file-pick.helpers';
import type { FilePickButtonProps } from './FilePickButton.types';

/** The browser's own file picker behind a secondary button: a label over a hidden input. */
export function FilePickButton({ label, accept, onFile, disabled, glyph }: FilePickButtonProps) {
  return (
    <label className={PICK_BUTTON}>
      {glyph}
      {label}
      <input
        type="file"
        accept={accept}
        disabled={disabled}
        className="sr-only"
        onChange={(e) => handOverPicked(e, onFile)}
      />
    </label>
  );
}

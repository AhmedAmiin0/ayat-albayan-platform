import type { SourceProps } from './Source.types';
import { pickedFile } from './source.helpers';

/** One source: a label over its hidden file input (the browser's own picker). */
export function Source({ accept, label, glyph, onFile, onKeyDown }: SourceProps) {
  const picked = pickedFile(onFile);
  return (
    <label className="ab-press grid cursor-pointer justify-items-center gap-1.5 rounded-md p-2 text-sm font-semibold text-ink hover:bg-sunk has-focus-visible:outline-2 has-focus-visible:outline-lapis">
      <span className="grid size-12 place-items-center rounded-full bg-accent text-lapis">
        {glyph}
      </span>
      {label}
      <input
        type="file"
        accept={accept}
        className="sr-only"
        onChange={picked}
        onKeyDown={onKeyDown}
      />
    </label>
  );
}

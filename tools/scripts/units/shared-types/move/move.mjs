// Moves one exported declaration to a package file and rewrites every importer (docs/62 part 3 §4).
import { dirname } from 'node:path';
import { cutDeclaration } from './cut.mjs';
import { rewriteImports } from './imports.mjs';
import { keepImported } from './own-import.mjs';
import { freshImport } from './syntax.mjs';

const appended = (target, declaration) =>
  target ? `${target.trimEnd()}\n\n${declaration}` : declaration;

/** path → new text of every file the move changes; `files` is path → text. */
export function moveDeclaration(files, { from, name, to, specifier }) {
  const cut = cutDeclaration(files.get(from) ?? '', name);
  const spec = { name, source: dirname(from), to: specifier };
  const line = freshImport({ typeOnly: cut.typeOnly, elements: [name], to: specifier });
  const own = keepImported(rewriteImports(from, cut.text, spec), { name, line });
  const changed = new Map(
    [...files]
      .filter(([path]) => path !== from)
      .map(([path, text]) => [path, rewriteImports(path, text, spec)])
      .filter(([path, text]) => text !== files.get(path)),
  );
  changed.set(from, own);
  changed.set(to, appended(files.get(to), cut.declaration));
  return changed;
}

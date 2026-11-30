// Deletes an app's copy of a declaration a package already has and points its users at the package.
import { dirname } from 'node:path';
import { cutDeclaration } from './cut.mjs';
import { rewriteImports } from './imports.mjs';
import { keepImported } from './own-import.mjs';
import { freshImport } from './syntax.mjs';

/** path → new text of every file the replacement changes; `files` is path → text. */
export function replaceDeclaration(files, { from, name, specifier, exported = name }) {
  const cut = cutDeclaration(files.get(from) ?? '', name);
  const spec = { name, source: dirname(from), to: specifier, exported };
  const element = exported === name ? name : `${exported} as ${name}`;
  const line = freshImport({
    typeOnly: cut.typeOnly,
    elements: [element],
    to: specifier,
  });
  const own = rewriteImports(from, cut.text, spec);
  const changed = new Map(
    [...files]
      .filter(([path]) => path !== from)
      .map(([path, text]) => [path, rewriteImports(path, text, spec)])
      .filter(([path, text]) => text !== files.get(path)),
  );
  changed.set(from, keepImported(own, { name, line }));
  return changed;
}

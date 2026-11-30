// Deletes an app's copy of a declaration a package already has and points its users at the package.
import { dirname } from 'node:path';
import ts from 'typescript';
import { cutDeclaration } from './cut.mjs';
import { rewriteImports } from './imports.mjs';
import { freshImport } from './syntax.mjs';

const TYPE_ONLY = /^(?:\/[/*][^\n]*\n)*export (?:type|interface) /;

function usesName(text, name) {
  const sf = ts.createSourceFile('x.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = (node) =>
    (ts.isIdentifier(node) && node.text === name) || ts.forEachChild(node, visit);
  return Boolean(ts.forEachChild(sf, visit));
}

function lastImportEnd(text) {
  const sf = ts.createSourceFile('x.ts', text, ts.ScriptTarget.Latest, true);
  return sf.statements.filter(ts.isImportDeclaration).at(-1)?.end;
}

function withImport(text, line) {
  const end = lastImportEnd(text);
  return end === undefined
    ? `${line}\n\n${text}`
    : `${text.slice(0, end)}\n${line}${text.slice(end)}`;
}

/** path → new text of every file the replacement changes; `files` is path → text. */
export function replaceDeclaration(files, { from, name, specifier, exported = name }) {
  const cut = cutDeclaration(files.get(from) ?? '', name);
  const spec = { name, source: dirname(from), to: specifier, exported };
  const element = exported === name ? name : `${exported} as ${name}`;
  const line = freshImport({
    typeOnly: TYPE_ONLY.test(cut.declaration),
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
  changed.set(from, usesName(own, name) ? withImport(own, line) : own);
  return changed;
}

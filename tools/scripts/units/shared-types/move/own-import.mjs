// The file a declaration leaves may still use its name; it then imports it from its new home.
import ts from 'typescript';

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

/** `text` with the import `line` added after its imports when it still uses `name`. */
export const keepImported = (text, { name, line }) =>
  usesName(text, name) ? withImport(text, line) : text;

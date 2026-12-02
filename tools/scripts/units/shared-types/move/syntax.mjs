// Small text helpers over import and export statements for the move codemod.
import { dirname, posix } from 'node:path';
import ts from 'typescript';
import { workspaceOf } from '../files.mjs';

// Every package's exports map `@ab/<pkg>/<sub>` to `src/<sub>` and its root to `src/index`, so
// the root names the whole src folder: a barrel there can re-export any module below it.
const PACKAGE = /^@ab\/([^/]+)(?:\/(.+))?$/;
const packageModule = (spec) => {
  const [, pkg, sub] = PACKAGE.exec(spec) ?? [];
  return sub ? `packages/${pkg}/src/${sub}` : `packages/${pkg}/src`;
};

const RESOLVERS = [
  [(spec) => spec.startsWith('@/'), (spec, path) => `${workspaceOf(path)}/src/${spec.slice(2)}`],
  [(spec) => spec.startsWith('.'), (spec, path) => posix.join(dirname(path), spec)],
  [(spec) => PACKAGE.test(spec), packageModule],
];

/** The module a file declares, as importers name it: its path without the extension. */
export const moduleOf = (path) => path.replace(/\.[cm]?[jt]sx?$/, '');

/** The repo path an app-local, relative or package specifier names, or null for any other. */
export function resolveSpecifier(spec, path) {
  const found = RESOLVERS.find(([accepts]) => accepts(spec));
  return found ? found[1](spec, path) : null;
}

const isNamedList = (node) => Boolean(node) && (ts.isNamedImports(node) || ts.isNamedExports(node));

export function elementsOf(statement) {
  const bindings = statement.importClause?.namedBindings ?? statement.exportClause;
  return isNamedList(bindings) ? [...bindings.elements] : [];
}

export const isMoved = (el, name) => (el.propertyName ?? el.name).text === name;

const headOf = (statement) => {
  const isImport = ts.isImportDeclaration(statement);
  const typeOnly = isImport ? statement.importClause?.isTypeOnly : statement.isTypeOnly;
  const word = `${isImport ? 'import' : 'export'}${typeOnly ? ' type' : ''}`;
  const name = statement.importClause?.name?.text;
  return name ? `${word} ${name},` : word;
};

/** The statement written again with `elements` as its named list. */
export function rebuild(statement, sf, elements) {
  const spec = statement.moduleSpecifier.getText(sf);
  return `${headOf(statement)} { ${elements.join(', ')} } from ${spec};`;
}

export const freshImport = ({ typeOnly, elements, to }) =>
  `import${typeOnly ? ' type' : ''} { ${elements.join(', ')} } from '${to}';`;

const lineEnd = (text, end) => end + (text[end] === '\n' ? 1 : 0);

const merged = (edits) => {
  const byStatement = new Map();
  for (const edit of edits) {
    const seen = byStatement.get(edit.statement) ?? {};
    byStatement.set(edit.statement, { ...seen, ...edit });
  }
  return [...byStatement.values()];
};

const replacement = (edit, sf) =>
  [edit.text ?? edit.statement.getText(sf), edit.append].filter(Boolean).join('\n');

/** Applies `{ statement, text?, append? }` edits; an empty result removes the line. */
export function applyEdits(text, sf, edits) {
  const spans = merged(edits).map((edit) => {
    const start = edit.statement.getStart(sf);
    const value = replacement(edit, sf);
    const end = value ? edit.statement.end : lineEnd(text, edit.statement.end);
    return { start, end, value };
  });
  return spans
    .toSorted((a, b) => b.start - a.start)
    .reduce((out, s) => out.slice(0, s.start) + s.value + out.slice(s.end), text);
}

// Points the importers of a moved name at its package and drops it from the old re-exports.
import ts from 'typescript';
import {
  applyEdits,
  elementsOf,
  freshImport,
  isMoved,
  rebuild,
  resolveSpecifier,
} from './syntax.mjs';

const isModuleStatement = (s) => ts.isImportDeclaration(s) || ts.isExportDeclaration(s);

// A barrel above the declaring module can re-export it with `export *`, so it counts as a source.
const nests = (inner, outer) => inner === outer || inner.startsWith(`${outer}/`);

const fromSource = (path, statement, source) => {
  const target = resolveSpecifier(statement.moduleSpecifier?.text ?? '', path);
  return Boolean(target) && (nests(target, source) || nests(source, target));
};

const bare = (el, exported) =>
  exported === el.name.text ? exported : `${exported} as ${el.name.text}`;

function split(statement, sf, { name, exported }) {
  const elements = elementsOf(statement);
  const typeOnly = Boolean(statement.importClause?.isTypeOnly ?? statement.isTypeOnly);
  const moved = elements
    .filter((el) => isMoved(el, name))
    .map((el) => ({ text: bare(el, exported), type: typeOnly || el.isTypeOnly }));
  const kept = elements.filter((el) => !isMoved(el, name)).map((el) => el.getText(sf));
  return { statement, moved, kept };
}

const fitsJoin = (moved) => (s) => moved.every((m) => m.type) || !s.importClause?.isTypeOnly;

const joinTarget = (sf, to, moved) =>
  sf.statements
    .filter((s) => ts.isImportDeclaration(s) && s.moduleSpecifier.text === to)
    .find(fitsJoin(moved));

function joinEdit(joined, { sf, moved }) {
  const typeImport = Boolean(joined.importClause?.isTypeOnly);
  const added = moved.map((m) => (m.type && !typeImport ? `type ${m.text}` : m.text));
  const elements = [...elementsOf(joined).map((el) => el.getText(sf)), ...added];
  return { statement: joined, text: rebuild(joined, sf, elements) };
}

function packageEdit({ sf, to, moved, anchor }) {
  const joined = joinTarget(sf, to, moved);
  const typeOnly = moved.every((m) => m.type);
  const append = freshImport({ typeOnly, elements: moved.map((m) => m.text), to });
  return joined ? joinEdit(joined, { sf, moved }) : { statement: anchor, append };
}

const ownEdit = (hit, sf) => ({
  statement: hit.statement,
  text: hit.kept.length > 0 ? rebuild(hit.statement, sf, hit.kept) : '',
});

/**
 * The text with `name` moved from imports of `source` (the declaring module, or a folder) to
 * imports of `to`, where the package exports it as `exported` (default `name`).
 */
export function rewriteImports(path, text, { name, source, to, exported = name }) {
  const sf = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const hits = sf.statements
    .filter((s) => isModuleStatement(s) && fromSource(path, s, source))
    .map((statement) => split(statement, sf, { name, exported }))
    .filter((hit) => hit.moved.length > 0);
  const imported = hits.filter((hit) => ts.isImportDeclaration(hit.statement));
  const moved = imported.flatMap((hit) => hit.moved);
  const anchor = imported[0]?.statement;
  const extra = anchor ? [packageEdit({ sf, to, moved, anchor })] : [];
  return applyEdits(text, sf, [...hits.map((hit) => ownEdit(hit, sf)), ...extra]);
}

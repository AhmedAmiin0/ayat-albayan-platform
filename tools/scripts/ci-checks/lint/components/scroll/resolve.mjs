// Finds the staff-web file that defines a component a JSX tag names, through index re-exports.
import ts from 'typescript';
import { parse } from '../../../comment-only/source.mjs';
import { resolveSpec } from '../resolve.mjs';

const SW = 'apps/staff-web/src/';
const DEPTH = 8;

const namesOf = (s) => {
  if (ts.isFunctionDeclaration(s)) return [s.name?.text];
  if (!ts.isVariableStatement(s)) return [];
  return s.declarationList.declarations.map((d) => (ts.isIdentifier(d.name) ? d.name.text : ''));
};

const declares = (sf, name) => sf.statements.some((s) => namesOf(s).includes(name));

/** The name `decl` re-exports `name` under in its module, or undefined. */
function sourceName(decl, name) {
  if (decl.exportClause === undefined) return name;
  const hit = (decl.exportClause.elements ?? []).find((e) => e.name.text === name);
  return hit === undefined ? undefined : (hit.propertyName ?? hit.name).text;
}

/** Where a re-export of the file sends `name`: { file, name } per export declaration. */
const hops = (tree, { file, name }, sf) =>
  sf.statements
    .filter((s) => ts.isExportDeclaration(s) && s.moduleSpecifier !== undefined)
    .map((s) => ({
      file: resolveSpec(tree, file, s.moduleSpecifier.text),
      name: sourceName(s, name),
    }))
    .filter((hop) => hop.file !== undefined && hop.name !== undefined);

/** The staff-web file that declares `at.name` as seen from `at.file`, or undefined. */
export function definer(tree, at) {
  const depth = at.depth ?? 0;
  if (depth > DEPTH || !at.file.startsWith(SW)) return undefined;
  const sf = parse(tree.read(at.file), at.file);
  if (declares(sf, at.name)) return at.file;
  return hops(tree, at, sf)
    .map((hop) => definer(tree, { ...hop, depth: depth + 1 }))
    .find((found) => found !== undefined);
}

const bindings = (tree, file, d) => {
  const path = resolveSpec(tree, file, d.moduleSpecifier.text);
  const names = d.importClause?.namedBindings?.elements ?? [];
  if (path === undefined) return [];
  return names.map((e) => [e.name.text, { file: path, name: (e.propertyName ?? e.name).text }]);
};

/** Local name → { file, name } it imports, for the file's named imports. */
export const importsOf = (tree, file, sf) =>
  new Map(sf.statements.filter(ts.isImportDeclaration).flatMap((d) => bindings(tree, file, d)));

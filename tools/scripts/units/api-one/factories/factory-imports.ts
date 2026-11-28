import ts from 'typescript';
import { identifiersNamed } from '../ast.ts';
import { namedImports } from '../source/imports.ts';
import type { TextEdit } from '../../components/model/model.types.ts';

const inside = (id: ts.Node, edits: readonly TextEdit[]): boolean =>
  edits.some((e) => id.getStart() >= e.start && id.getEnd() <= e.end);

/** References to `name` outside imports that no edit removes. */
const stillUsed = (sf: ts.SourceFile, name: string, edits: readonly TextEdit[]): boolean =>
  identifiersNamed(sf, name).some((id) => !ts.isImportSpecifier(id.parent) && !inside(id, edits));

const TYPE = /^type /;
const typesOnly = (names: readonly string[]): boolean => names.every((n) => n.startsWith('type '));

const listEdit = (named: ts.NamedImports, names: readonly string[]): TextEdit => ({
  start: named.getStart(),
  end: named.getEnd(),
  value: `{ ${names.join(', ')} }`,
});

/** `import { type A, type B }` → `import type { A, B }`. */
const asTypeImport = (named: ts.NamedImports, names: readonly string[]): TextEdit => ({
  start: named.parent.getStart(),
  end: named.getEnd(),
  value: `type { ${names.map((n) => n.replace(TYPE, '')).join(', ')} }`,
});

const specifierName = (e: ts.ImportSpecifier): string => e.name.text;

/** The import naming ApiClient: names no longer used go, `type Call` joins it. */
export function importEdits(sf: ts.SourceFile, edits: readonly TextEdit[]): TextEdit[] {
  const named = sf.statements
    .map(namedImports)
    .find((n) => n?.elements.some((e) => specifierName(e) === 'ApiClient'));
  if (named === undefined) return [];
  const has = new Set(named.elements.map(specifierName));
  const gone = new Set(['ApiClient', 'callWith'].filter((n) => !stillUsed(sf, n, edits)));
  const kept = named.elements.filter((e) => !gone.has(specifierName(e))).map((e) => e.getText());
  const typeOnly = named.parent.phaseModifier === ts.SyntaxKind.TypeKeyword;
  const names = [...kept, ...(has.has('Call') ? [] : [typeOnly ? 'Call' : 'type Call'])];
  return [typesOnly(names) && !typeOnly ? asTypeImport(named, names) : listEdit(named, names)];
}

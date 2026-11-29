import ts from 'typescript';
import { identifiersNamed } from '../ast.ts';
import type { TextEdit } from '../../components/model/model.types.ts';

const isTypeClause = (clause: ts.ImportClause): boolean =>
  clause.phaseModifier === ts.SyntaxKind.TypeKeyword;

const specText =
  (typeClause: boolean) =>
  (s: ts.ImportSpecifier): string =>
    typeClause && !s.isTypeOnly ? `type ${s.getText()}` : s.getText();

const namedOf = (d: ts.ImportDeclaration): ts.NamedImports | undefined => {
  const named = d.importClause?.namedBindings;
  return named && ts.isNamedImports(named) ? named : undefined;
};

const namesClient = (d: ts.ImportDeclaration): boolean =>
  namedOf(d)?.elements.some((e) => e.name.text === 'ApiClient') ?? false;

/** The import naming ApiClient drops it once no type uses it, and brings callWith instead. */
export function importEdits(sf: ts.SourceFile, clientTypes: number): TextEdit[] {
  const decl = sf.statements.filter(ts.isImportDeclaration).find(namesClient);
  const named = decl ? namedOf(decl) : undefined;
  if (!decl?.importClause || !named) return [];
  const stillUsed = identifiersNamed(sf, 'ApiClient').length - 1 > clientTypes;
  const kept = named.elements.filter((e) => stillUsed || e.name.text !== 'ApiClient');
  const names = [...kept.map(specText(isTypeClause(decl.importClause))), 'callWith'];
  const value = `import { ${names.join(', ')} } from ${decl.moduleSpecifier.getText()};`;
  return [{ start: decl.getStart(), end: decl.getEnd(), value }];
}

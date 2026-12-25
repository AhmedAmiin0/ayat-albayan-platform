import ts from 'typescript';

/** `{ type A, type B }`: names the compiler drops, and the import with them. */
const onlyTypes = (names: readonly { isTypeOnly: boolean }[]): boolean =>
  names.length > 0 && names.every((n) => n.isTypeOnly);

function importRuns({ importClause }: ts.ImportDeclaration): boolean {
  if (importClause === undefined) return true;
  const { phaseModifier, name, namedBindings } = importClause;
  const typesOnly =
    name === undefined &&
    namedBindings !== undefined &&
    ts.isNamedImports(namedBindings) &&
    onlyTypes(namedBindings.elements);
  return phaseModifier !== ts.SyntaxKind.TypeKeyword && !typesOnly;
}

function exportRuns({ isTypeOnly, exportClause }: ts.ExportDeclaration): boolean {
  const typesOnly =
    exportClause !== undefined &&
    ts.isNamedExports(exportClause) &&
    onlyTypes(exportClause.elements);
  return !isTypeOnly && !typesOnly;
}

const runs = (s: ts.ImportDeclaration | ts.ExportDeclaration): boolean =>
  ts.isImportDeclaration(s) ? importRuns(s) : exportRuns(s);

/**
 * The modules a file loads before its own code runs. Types load nothing, and `import()` runs
 * later, so neither can leave a name undefined at start.
 */
export function runtimeImports(text: string): string[] {
  const source = ts.createSourceFile('file.ts', text, ts.ScriptTarget.Latest);
  return source.statements
    .filter((s) => ts.isImportDeclaration(s) || ts.isExportDeclaration(s))
    .filter(runs)
    .flatMap(({ moduleSpecifier: m }) => (m && ts.isStringLiteral(m) ? [m.text] : []));
}

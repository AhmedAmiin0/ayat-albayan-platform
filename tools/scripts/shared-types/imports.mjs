import ts from 'typescript';
import { parse } from './declarations.mjs';

const importedName = (element) => (element.propertyName ?? element.name).text;

const importNames = (node) => {
  const bindings = node.importClause?.namedBindings;
  const named = bindings && ts.isNamedImports(bindings);
  return named ? bindings.elements.map(importedName) : [];
};

const exportNames = (node) => {
  const clause = node.exportClause;
  const named = clause && ts.isNamedExports(clause);
  return named ? clause.elements.map(importedName) : [];
};

const readers = [
  [ts.isImportDeclaration, importNames],
  [(node) => ts.isExportDeclaration(node) && node.moduleSpecifier, exportNames],
];

const importOf = (node, path) => {
  const reader = readers.find(([is]) => is(node))?.[1];
  const names = reader ? reader(node) : [];
  return names.length > 0 ? [{ path, specifier: node.moduleSpecifier.text, names }] : [];
};

export const listImports = ({ path, text }) =>
  parse({ path, text }).statements.flatMap((node) => importOf(node, path));

import ts from 'typescript';
import { aliasShape, fieldsShape, objectShape, stringsShape, unionShape } from './shape.mjs';

const isExported = (node) =>
  (ts.getModifiers(node) ?? []).some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword);

const typeAlias = (node, file) => {
  const union = unionShape(node.type);
  const literal = ts.isTypeLiteralNode(node.type);
  const kind = union ? 'union' : 'type';
  const shape = literal ? fieldsShape(node.type.members, file) : aliasShape(node.type, file);
  return { name: node.name.text, kind, shape: union ?? shape };
};

const interfaceOf = (node, file) => ({
  name: node.name.text,
  kind: 'interface',
  shape: fieldsShape(node.members, file),
});

const unwrapSatisfies = (node) => (ts.isSatisfiesExpression(node) ? node.expression : node);

const isConstAssertion = (node) => ts.isAsExpression(node) && node.type.getText() === 'const';

const constValue = (expression, file) => {
  const value = expression.expression;
  const object = ts.isObjectLiteralExpression(value);
  const tuple = ts.isArrayLiteralExpression(value);
  const shape = tuple ? stringsShape(value.elements) : undefined;
  const found = object ? { kind: 'object', shape: objectShape(value, file) } : undefined;
  return found ?? (shape ? { kind: 'tuple', shape } : undefined);
};

const isZodEnum = (node, file) =>
  ts.isCallExpression(node) &&
  node.expression.getText(file) === 'z.enum' &&
  node.arguments.length > 0 &&
  ts.isArrayLiteralExpression(node.arguments[0]);

const zodEnum = (node) => {
  const shape = stringsShape(node.arguments[0].elements);
  return shape ? { kind: 'enum', shape } : undefined;
};

const variableValue = (initializer, file) => {
  const expression = unwrapSatisfies(initializer);
  const asConst = isConstAssertion(expression);
  const constant = asConst ? constValue(expression, file) : undefined;
  return constant ?? (isZodEnum(expression, file) ? zodEnum(expression) : undefined);
};

const variables = (node, file) =>
  node.declarationList.declarations
    .filter((item) => item.initializer && ts.isIdentifier(item.name))
    .map((item) => ({ name: item.name.text, ...variableValue(item.initializer, file) }))
    .filter(({ kind }) => kind);

const readers = [
  [ts.isTypeAliasDeclaration, (node, file) => [typeAlias(node, file)]],
  [ts.isInterfaceDeclaration, (node, file) => [interfaceOf(node, file)]],
  [ts.isVariableStatement, variables],
];

const declarationsOf = (node, file) => {
  const reader = readers.find(([is]) => is(node))?.[1];
  return reader && isExported(node) ? reader(node, file) : [];
};

const scriptKind = (path) => (path.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);

export const parse = ({ path, text }) =>
  ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, scriptKind(path));

export const listDeclarations = ({ path, text }) => {
  const file = parse({ path, text });
  return file.statements.flatMap((node) =>
    declarationsOf(node, file).map((found) => ({ path, ...found })),
  );
};

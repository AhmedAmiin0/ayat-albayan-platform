import ts from 'typescript';

const squash = (text) => text.replace(/\s+/g, '');

const literalSet = (texts) => `union:${[...texts].sort().join('|')}`;

const quoted = (text) => `'${text}'`;

const isStringLiteralType = (node) =>
  ts.isLiteralTypeNode(node) && ts.isStringLiteral(node.literal);

export const unionShape = (node) => {
  const parts = ts.isUnionTypeNode(node) ? node.types : [node];
  const literal = parts.every(isStringLiteralType);
  return literal ? literalSet(parts.map((part) => quoted(part.literal.text))) : undefined;
};

export const stringsShape = (elements) => {
  const literal = elements.every((element) => ts.isStringLiteral(element));
  return literal ? literalSet(elements.map((element) => quoted(element.text))) : undefined;
};

const fieldOf = (member, file) => {
  const optional = member.questionToken ? '?' : '';
  const type = member.type ? squash(member.type.getText(file)) : 'unknown';
  return `${member.name.getText(file)}${optional}:${type}`;
};

export const fieldsShape = (members, file) => {
  const fields = members.filter((member) => ts.isPropertySignature(member));
  return `fields{${fields
    .map((member) => fieldOf(member, file))
    .sort()
    .join(';')}}`;
};

const valueKinds = [
  [ts.isStringLiteralLike, 'string'],
  [ts.isNumericLiteral, 'number'],
  [(node) => node.kind === ts.SyntaxKind.TrueKeyword, 'boolean'],
  [(node) => node.kind === ts.SyntaxKind.FalseKeyword, 'boolean'],
  [ts.isObjectLiteralExpression, 'object'],
  [ts.isArrayLiteralExpression, 'array'],
];

const valueKind = (node) => valueKinds.find(([is]) => is(node))?.[1] ?? 'other';

const propertyOf = (property, file) => {
  const value = ts.isPropertyAssignment(property) ? valueKind(property.initializer) : 'other';
  return `${property.name?.getText(file) ?? '...'}:${value}`;
};

export const objectShape = (node, file) =>
  `object{${node.properties
    .map((property) => propertyOf(property, file))
    .sort()
    .join(';')}}`;

export const aliasShape = (node, file) => `alias:${squash(node.getText(file))}`;

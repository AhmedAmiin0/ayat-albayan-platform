import ts from 'typescript';
import { identifiersNamed, narrow, propKey } from '../ast.ts';
import { callLists } from './calls.ts';
import type { Use } from './client-tests.types.ts';

const PAIR = ['apiFetch', 'apiSend'];
const ASSERTS = new Set(['toHaveBeenCalledWith', 'toHaveBeenLastCalledWith']);
const ARGS = new Map<string, readonly number[]>([
  ['apiFetch', [1]],
  ['apiSend', [2, 3]],
]);

const isBareFn = (e: ts.Expression): boolean => ts.isCallExpression(e) && e.getText() === 'vi.fn()';

const isNamedProp = (p: ts.ObjectLiteralElementLike): boolean =>
  ts.isShorthandPropertyAssignment(p) || (ts.isPropertyAssignment(p) && isBareFn(p.initializer));

const isPairProp = (p: ts.ObjectLiteralElementLike): boolean =>
  PAIR.includes(propKey(p)) && isNamedProp(p);

const hasPairShape = (props: readonly ts.ObjectLiteralElementLike[]): boolean =>
  props.every(isPairProp) && props.some(ts.isShorthandPropertyAssignment);

const isClientTyped = (decl: ts.VariableDeclaration): boolean =>
  decl.type?.getText() === 'ApiClient' && ts.isIdentifier(decl.name);

/** `const client: ApiClient = { apiFetch, apiSend: vi.fn() }`: only the pair, by name or bare. */
export function clientDecl(literal: ts.Node): ts.VariableDeclaration | undefined {
  const decl = narrow(literal.parent, ts.isVariableDeclaration);
  const props = narrow(literal, ts.isObjectLiteralExpression)?.properties ?? [];
  return decl && isClientTyped(decl) && hasPairShape(props) ? decl : undefined;
}

const isLone = (p: ts.VariableDeclaration): boolean =>
  narrow(p.parent, ts.isVariableDeclarationList)?.declarations.length === 1;

const isMockDecl = (p: ts.Node, id: ts.Identifier): p is ts.VariableDeclaration =>
  ts.isVariableDeclaration(p) &&
  p.name === id &&
  (p.initializer?.getText().startsWith('vi.fn(') ?? false) &&
  isLone(p);

const isBinding = (p: ts.Node, id: ts.Identifier): boolean =>
  ts.isBindingElement(p) && p.name === id && !p.propertyName && !p.initializer;

const isElement = (p: ts.Node, id: ts.Identifier): boolean =>
  ts.isShorthandPropertyAssignment(p) || isBinding(p, id);

/** `saved.apiSend`, read off a helper's result by a plain name, stands where the mock would. */
export function subjectOf(id: ts.Identifier): ts.Expression {
  const access = narrow(id.parent, ts.isPropertyAccessExpression);
  return access?.name === id && ts.isIdentifier(access.expression) ? access : id;
}

const expectOf = (node: ts.Expression): ts.CallExpression | undefined => {
  const call = narrow(node.parent, ts.isCallExpression);
  return call?.expression.getText() === 'expect' && call.arguments[0] === node ? call : undefined;
};

const matcherOf = (id: ts.Identifier): ts.Node | undefined => {
  const access = narrow(expectOf(subjectOf(id))?.parent, ts.isPropertyAccessExpression);
  return access && ASSERTS.has(access.name.text) ? access.parent : undefined;
};

const takesArgs = (name: string, call: ts.CallExpression): boolean =>
  ARGS.get(name)?.includes(call.arguments.length) ?? false;

function assertCall(id: ts.Identifier): ts.CallExpression | undefined {
  const outer = narrow(matcherOf(id), ts.isCallExpression);
  return outer && takesArgs(id.text, outer) ? outer : undefined;
}

const inClient = (p: ts.Node): boolean =>
  (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p)) &&
  clientDecl(p.parent) !== undefined;

function useOf(id: ts.Identifier): Use {
  const p = id.parent;
  const call = assertCall(id);
  const lists = callLists(subjectOf(id), id.text);
  if (inClient(p)) return { kind: 'client', id };
  if (isMockDecl(p, id)) return { kind: 'decl', id, decl: p };
  if (call) return { kind: 'assert', id, call };
  if (lists) return { kind: 'calls', id, lists };
  return isElement(p, id) ? { kind: 'element', id } : { kind: 'other', id };
}

/** Every apiFetch and apiSend name in the file, with the place it stands in. */
export const pairUses = (sf: ts.SourceFile): Use[] =>
  PAIR.flatMap((name) => identifiersNamed(sf, name)).map(useOf);

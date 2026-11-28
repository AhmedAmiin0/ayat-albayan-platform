import ts from 'typescript';
import { identifiersNamed, lineEnd, narrow } from '../ast.ts';
import type { UseEdit } from './factories.types.ts';

/** `callWith(id)`: the call expression when the client is its one argument. */
export const callWithOf = (id: ts.Identifier): ts.CallExpression | undefined => {
  const call = narrow(id.parent, ts.isCallExpression);
  const callee = narrow(call?.expression, ts.isIdentifier)?.text;
  return callee === 'callWith' && call?.arguments.length === 1 ? call : undefined;
};

const callDeclaration = (call: ts.CallExpression): ts.VariableDeclaration | undefined => {
  const decl = narrow(call.parent, ts.isVariableDeclaration);
  return narrow(decl?.name, ts.isIdentifier)?.text === 'call' ? decl : undefined;
};

/** `const call = callWith(client);` alone in its statement: the statement to drop. */
function bindingStatement(call: ts.CallExpression): ts.VariableStatement | undefined {
  const statement = narrow(callDeclaration(call)?.parent.parent, ts.isVariableStatement);
  return statement?.declarationList.declarations.length === 1 ? statement : undefined;
}

const lineStart = (node: ts.Node): number =>
  node.getSourceFile().text.lastIndexOf('\n', node.getStart()) + 1;

function callWithEdit(call: ts.CallExpression): UseEdit {
  const statement = bindingStatement(call);
  return statement === undefined
    ? { kind: 'edit', edit: { start: call.getStart(), end: call.getEnd(), value: 'call' } }
    : { kind: 'edit', edit: { start: lineStart(statement), end: lineEnd(statement), value: '' } };
}

const isArgument = (id: ts.Identifier): boolean =>
  narrow(id.parent, ts.isCallExpression)?.arguments.some((a) => a === id) ?? false;

const renamed = (id: ts.Identifier): UseEdit => ({
  kind: 'edit',
  edit: { start: id.getStart(), end: id.getEnd(), value: 'call' },
});

/** One use of the client: through callWith, handed on as an argument, or left. */
export function useEdit(id: ts.Identifier): UseEdit {
  const call = callWithOf(id);
  if (call !== undefined) return callWithEdit(call);
  return isArgument(id) ? renamed(id) : { kind: 'left', reason: `uses ${id.parent.getText()}` };
}

const isCallWith = (n: ts.Node | undefined): boolean =>
  narrow(narrow(n, ts.isCallExpression)?.expression, ts.isIdentifier)?.text === 'callWith';

const declaresCall = (n: ts.Node): boolean =>
  (ts.isVariableDeclaration(n) || ts.isParameter(n)) &&
  narrow(n.name, ts.isIdentifier)?.text === 'call';

const isBinding = (n: ts.Node): boolean =>
  isCallWith(narrow(n, ts.isVariableDeclaration)?.initializer);

/** A local `call` the rewrite would shadow: any declaration that is not `callWith(client)`. */
export const shadowsCall = (fn: ts.Node): boolean =>
  identifiersNamed(fn, 'call')
    .map((id) => id.parent)
    .filter(declaresCall)
    .some((d) => !isBinding(d));

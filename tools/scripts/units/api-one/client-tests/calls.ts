import ts from 'typescript';
import { narrow } from '../ast.ts';

const ARGS = new Map<string, readonly number[]>([
  ['apiFetch', [1]],
  ['apiSend', [2, 3]],
]);

const member = (node: ts.Node, name: string): ts.PropertyAccessExpression | undefined => {
  const access = narrow(node.parent, ts.isPropertyAccessExpression);
  return access?.expression === node && access.name.text === name ? access : undefined;
};

/** `expect(<node>).toEqual(<one argument>)` → that argument. */
const expectOf = (node: ts.Node): ts.CallExpression | undefined => {
  const call = narrow(node.parent, ts.isCallExpression);
  return call?.expression.getText() === 'expect' && call.arguments[0] === node ? call : undefined;
};

function toEqualArg(node: ts.Node | undefined): ts.Expression | undefined {
  const expected = node && expectOf(node);
  const call = narrow(expected && member(expected, 'toEqual')?.parent, ts.isCallExpression);
  return call?.arguments.length === 1 ? call.arguments[0] : undefined;
}

const argLists = (list: ts.ArrayLiteralExpression): ts.ArrayLiteralExpression[] =>
  list.elements.flatMap((e) => (ts.isArrayLiteralExpression(e) ? [e] : []));

const counted =
  (name: string) =>
  (list: ts.ArrayLiteralExpression): boolean =>
    ARGS.get(name)?.includes(list.elements.length) ?? false;

/** Every element an argument list; an empty list (no call of one kind) has no one-mock match. */
const allCounted = (name: string, lists: ts.ArrayLiteralExpression[], total: number): boolean =>
  lists.length > 0 && lists.length === total && lists.every(counted(name));

/**
 * `expect(apiSend.mock.calls).toEqual([[m, p, b], …])` → its argument lists, when each is written
 * out with the pair function's own argument count.
 */
export function callLists(
  subject: ts.Expression,
  name: string,
): ts.ArrayLiteralExpression[] | undefined {
  const mock = member(subject, 'mock');
  const outer = narrow(mock && toEqualArg(member(mock, 'calls')), ts.isArrayLiteralExpression);
  const lists = outer ? argLists(outer) : [];
  return outer && allCounted(name, lists, outer.elements.length) ? lists : undefined;
}

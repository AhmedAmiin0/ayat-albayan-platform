import ts from 'typescript';
import { narrow } from '../ast.ts';
import type { MockKind, Use } from './mocks.types.ts';

// The pair's argument order: apiFetch(path, init), apiSend(method, path, body); init is not seen.
const TUPLES: Record<MockKind, string> = {
  read: 'reads().map((r): [string] => [r.path])',
  write: 'writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])',
};

const named = (node: ts.PropertyAccessExpression | undefined, name: string): boolean =>
  node?.name.text === name;

/** The `X.mock.calls` access that starts at `id`. */
function callsOf(id: ts.Identifier): ts.PropertyAccessExpression | undefined {
  const access = narrow(id.parent, ts.isPropertyAccessExpression);
  const calls = narrow(access?.parent, ts.isPropertyAccessExpression);
  const fits = access?.expression === id && named(access, 'mock') && named(calls, 'calls');
  return fits ? calls : undefined;
}

/** `X.mock.calls`: the same argument tuples, read off the requests mockCall saw. */
export function callsListUse(id: ts.Identifier, kind: MockKind, mock: string): Use | undefined {
  const calls = callsOf(id);
  if (calls === undefined) return undefined;
  const value = `${mock}.${TUPLES[kind]}`;
  return { ok: true, edit: { start: calls.getStart(), end: calls.getEnd(), value } };
}

import ts from 'typescript';
import { narrow } from '../ast.ts';
import { findAll } from '../../components/model/source.ts';
import type { Use } from './mocks.types.ts';
import { MOCK } from './uses.ts';

// mockCall keeps its requests outside the test runner's registry, so a global clear or reset
// would leave the earlier tests' requests in place.
const FOLLOW: Readonly<Partial<Record<string, string>>> = {
  clearAllMocks: 'clear',
  resetAllMocks: 'reset',
};

const RUNNERS = new Set(['jest', 'vi']);

const followOf = (call: ts.CallExpression): string | undefined => {
  const access = narrow(call.expression, ts.isPropertyAccessExpression);
  const runner = access !== undefined && RUNNERS.has(access.expression.getText());
  return runner ? FOLLOW[access.name.text] : undefined;
};

const indentOf = (node: ts.Node): string =>
  /[ \t]*$/.exec(node.getSourceFile().text.slice(0, node.getStart()))?.[0] ?? '';

const after = (statement: ts.Statement, line: string): Use => ({
  ok: true,
  edit: {
    start: statement.getEnd(),
    end: statement.getEnd(),
    value: `\n${indentOf(statement)}${line}`,
  },
});

const asBlock = (call: ts.CallExpression, line: string): Use => ({
  ok: true,
  edit: { start: call.getStart(), end: call.getEnd(), value: `{ ${call.getText()}; ${line} }` },
});

const isArrowBody = (call: ts.CallExpression): boolean =>
  narrow(call.parent, ts.isArrowFunction)?.body === call;

function edit(call: ts.CallExpression, method: string): Use {
  const line = `${MOCK}.${method}();`;
  const statement = narrow(call.parent, ts.isExpressionStatement);
  if (statement !== undefined) return after(statement, line);
  return isArrowBody(call)
    ? asBlock(call, line)
    : { ok: false, refused: `${call.getText()} used as a value` };
}

/** Each `jest|vi.clearAllMocks()` / `resetAllMocks()` followed by the same on mockCall. */
export function clearAllUses(sf: ts.SourceFile): Use[] {
  return findAll(sf, ts.isCallExpression)
    .filter(ts.isCallExpression)
    .flatMap((call) => {
      const method = followOf(call);
      return method === undefined ? [] : [edit(call, method)];
    });
}

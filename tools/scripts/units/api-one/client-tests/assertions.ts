import type ts from 'typescript';
import type { TextEdit } from '../../components/model/model.types.ts';

const field = (key: string, arg: ts.Expression): string =>
  arg.getText() === key ? key : `${key}: ${arg.getText()}`;

const isBody = (arg: ts.Expression | undefined): arg is ts.Expression =>
  arg !== undefined && arg.getText() !== 'undefined';

/** The fields each pair function's arguments name, in its own argument order. */
const KEYS = new Map<string, readonly string[]>([
  ['apiFetch', ['path']],
  ['apiSend', ['method', 'path', 'body']],
]);

/** A pair assertion's arguments as the one request it matches; an undefined body is left out. */
function matchText(name: string, args: readonly ts.Expression[]): string {
  const keys = KEYS.get(name) ?? [];
  const fields = args.flatMap((arg, i) => {
    const key = keys[i] ?? '';
    return key === 'body' && !isBody(arg) ? [] : [field(key, arg)];
  });
  return `expect.objectContaining({ ${fields.join(', ')} })`;
}

const rename = (id: ts.Identifier): TextEdit => ({
  start: id.getStart(),
  end: id.getEnd(),
  value: 'request',
});

/** `expect(apiSend.mock.calls).toEqual([[m, p, b]])`: each argument list becomes one request. */
export const callsEdits = (id: ts.Identifier, lists: readonly ts.ArrayLiteralExpression[]) => [
  rename(id),
  ...lists.flatMap((list): TextEdit[] => {
    const args = [...list.elements];
    const [first] = args;
    const end = args.at(-1)?.getEnd();
    return first && end ? [{ start: first.getStart(), end, value: matchText(id.text, args) }] : [];
  }),
];

/** `expect(apiSend).toHaveBeenCalledWith(m, p, b)` → `expect(request)…(objectContaining)`. */
export function assertEdits(id: ts.Identifier, call: ts.CallExpression): TextEdit[] {
  const args = [...call.arguments];
  const start = args[0]?.getStart() ?? call.getEnd();
  const end = args.at(-1)?.getEnd() ?? call.getEnd();
  return [rename(id), { start, end, value: matchText(id.text, args) }];
}

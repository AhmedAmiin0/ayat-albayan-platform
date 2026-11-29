import ts from 'typescript';
import { lineOf } from '../ast.ts';
import { findAll } from '../../components/model/source.ts';
import { PAIR_TARGET } from './pair.ts';
import type { Planned } from './source.types.ts';

const shorthandNames = (o: ts.ObjectLiteralExpression): string[] =>
  o.properties.filter(ts.isShorthandPropertyAssignment).map((p) => p.name.text);

/** The one function an object of only imported pair names becomes, or undefined. */
function targetOf(o: ts.ObjectLiteralExpression, imported: ReadonlyMap<string, string>) {
  const names = shorthandNames(o);
  const own = names.length === o.properties.length && names.every((n) => imported.has(n));
  const targets = new Set(names.map((n) => PAIR_TARGET.get(n)));
  return own && names.length > 0 && targets.size === 1 ? [...targets][0] : undefined;
}

function planObject(o: ts.ObjectLiteralExpression, target: string): Planned {
  const names = shorthandNames(o);
  const name = names[0] ?? '';
  const edit = { start: o.getStart(), end: o.getEnd(), value: target };
  return {
    found: { line: lineOf(o), result: 'rewritten', reason: `{ ${names.join(', ')} } → ${target}` },
    edit: { edit, named: { name, target, plain: true } },
  };
}

/** `{ apiFetch, apiSend }` of the kit's imported pair, handed on as a client: it becomes call. */
export function planPairObjects(
  sf: ts.SourceFile,
  imported: ReadonlyMap<string, string>,
  blocked: (target: string) => string | undefined,
): Planned[] {
  return findAll(sf, ts.isObjectLiteralExpression)
    .filter(ts.isObjectLiteralExpression)
    .flatMap((o) => {
      const target = targetOf(o, imported);
      return target === undefined || blocked(target) !== undefined ? [] : [planObject(o, target)];
    });
}

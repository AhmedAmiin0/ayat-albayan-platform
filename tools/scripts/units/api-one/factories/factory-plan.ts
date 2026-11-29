import ts from 'typescript';
import { identifiersNamed, narrow } from '../ast.ts';
import { findAll } from '../../components/model/source.ts';
import { shadowsCall, useEdit } from './client-uses.ts';
import type { ClientParam, FactoryFn, FactoryPlan } from './factories.types.ts';

const isFactoryFn = (n: ts.Node): n is FactoryFn =>
  ts.isFunctionDeclaration(n) || ts.isArrowFunction(n) || ts.isFunctionExpression(n);

const namesApiClient = (p: ts.ParameterDeclaration): boolean =>
  p.type !== undefined && identifiersNamed(p.type, 'ApiClient').length > 0;

/** The parameters typed with ApiClient, each with its function, in source order. */
export const clientParams = (sf: ts.SourceFile): ClientParam[] =>
  findAll(sf, ts.isParameter)
    .filter(ts.isParameter)
    .filter(namesApiClient)
    .flatMap((param) => {
      const fn = narrow(param.parent, isFactoryFn);
      return fn === undefined ? [] : [{ param, fn }];
    });

const fnName = (fn: FactoryFn): string =>
  fn.name?.getText() ?? narrow(fn.parent, ts.isVariableDeclaration)?.name.getText() ?? '';

const isPlain = (p: ts.ParameterDeclaration): boolean =>
  p.name.getText() === 'client' && p.type?.getText() === 'ApiClient';

function planPlain(param: ts.ParameterDeclaration, fn: FactoryFn): FactoryPlan {
  const uses = identifiersNamed(fn, 'client')
    .filter((id) => id !== param.name)
    .map(useEdit);
  const left = uses.find((u) => u.kind === 'left');
  if (left?.kind === 'left') return { kind: 'left', param, reason: left.reason };
  const head = { start: param.getStart(), end: param.getEnd(), value: 'call: Call' };
  const edits = uses.flatMap((u) => (u.kind === 'edit' ? [u.edit] : []));
  return { kind: 'rewrite', param, edits: [head, ...edits], name: fnName(fn) };
}

/** One `client: ApiClient` factory: rewritten to take the call, or left with its reason. */
export function planFactory({ param, fn }: ClientParam): FactoryPlan {
  const typed = isPlain(param) ? undefined : `client typed ${param.getText()}`;
  const reason = shadowsCall(fn) ? 'a local named call' : typed;
  return reason === undefined ? planPlain(param, fn) : { kind: 'left', param, reason };
}

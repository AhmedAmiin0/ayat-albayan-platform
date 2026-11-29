import type ts from 'typescript';
import type { TextEdit } from '../../components/model/model.types.ts';

/** A function-like whose `client: ApiClient` parameter the pass rewrites. */
export type FactoryFn = ts.FunctionDeclaration | ts.ArrowFunction | ts.FunctionExpression;

/** A `client` parameter typed with ApiClient and the function that declares it. */
export interface ClientParam {
  param: ts.ParameterDeclaration;
  fn: FactoryFn;
}

/** One factory: its edits when every use of the client can move to the call, or why not. */
export type FactoryPlan =
  | { kind: 'rewrite'; param: ts.ParameterDeclaration; edits: TextEdit[]; name: string }
  | { kind: 'left'; param: ts.ParameterDeclaration; reason: string };

/** A use of the client inside its factory: the edit it takes, or why it cannot move. */
export type UseEdit = { kind: 'edit'; edit: TextEdit } | { kind: 'left'; reason: string };

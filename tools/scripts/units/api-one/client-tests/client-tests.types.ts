import type ts from 'typescript';

/** Where one apiFetch or apiSend name stands in a client-core test. */
export type Use =
  | { kind: 'decl'; id: ts.Identifier; decl: ts.VariableDeclaration }
  | { kind: 'client'; id: ts.Identifier }
  | { kind: 'element'; id: ts.Identifier }
  | { kind: 'assert'; id: ts.Identifier; call: ts.CallExpression }
  | { kind: 'calls'; id: ts.Identifier; lists: ts.ArrayLiteralExpression[] }
  | { kind: 'other'; id: ts.Identifier };

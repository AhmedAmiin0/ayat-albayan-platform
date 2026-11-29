import ts from 'typescript';
import { narrow } from '../ast.ts';
import type { TextEdit } from '../../components/model/model.types.ts';

const isUnused = (p: ts.ParameterDeclaration): boolean =>
  ts.isIdentifier(p.name) && p.name.text.startsWith('_');

const arrowOf = (decl: ts.VariableDeclaration): ts.ArrowFunction | undefined => {
  const fn = narrow(decl.initializer, ts.isCallExpression);
  const arrow = narrow(fn?.arguments[0], ts.isArrowFunction);
  return arrow?.parameters.every(isUnused) ? arrow : undefined;
};

const asyncOf = (arrow: ts.ArrowFunction): string =>
  arrow.modifiers?.some((m) => m.kind === ts.SyntaxKind.AsyncKeyword) ? 'async ' : '';

/** A mock's answer as text: unused typed parameters dropped, since reads and sends share one. */
export function answerText(decl: ts.VariableDeclaration): string {
  const arrow = arrowOf(decl);
  const own = decl.initializer?.getText() ?? '';
  return arrow ? `vi.fn(${asyncOf(arrow)}() => ${arrow.body.getText()})` : own;
}

/** The one request mock keeps the shared answer, written without the dropped parameters. */
export function answerEdits(decl: ts.VariableDeclaration): TextEdit[] {
  const init = decl.initializer;
  const text = answerText(decl);
  return init && text !== init.getText()
    ? [{ start: init.getStart(), end: init.getEnd(), value: text }]
    : [];
}

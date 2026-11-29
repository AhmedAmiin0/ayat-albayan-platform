import ts from 'typescript';
import { lineEnd } from '../ast.ts';
import type { TextEdit } from '../../components/model/model.types.ts';
import type { Use } from './client-tests.types.ts';
import { answerEdits } from './answers.ts';
import { groupBy } from './group.ts';

type Of<K extends Use['kind']> = Extract<Use, { kind: K }>;

const lineStart = (text: string, pos: number): number => text.lastIndexOf('\n', pos - 1) + 1;

/** In each scope the first mock becomes `request`; a second one (same answer) goes. */
export function declEdits(decls: readonly Of<'decl'>[]): TextEdit[] {
  return groupBy(decls, (d) => d.decl.parent.parent.parent).flatMap(([first, ...rest]) => [
    ...(first
      ? [
          { start: first.id.getStart(), end: first.id.getEnd(), value: 'request' },
          ...answerEdits(first.decl),
        ]
      : []),
    ...rest.map(({ decl }) => {
      const stmt = decl.parent.parent;
      const text = stmt.getSourceFile().text;
      return { start: lineStart(text, stmt.getStart()), end: lineEnd(stmt), value: '' };
    }),
  ]);
}

/** Within one braces pair, the first of the pair is renamed and the other leaves with its comma. */
export function elementEdits(elements: readonly Of<'element'>[]): TextEdit[] {
  return groupBy(elements, (e) => e.id.parent.parent).flatMap(([first, ...rest]) => [
    ...(first ? [{ start: first.id.getStart(), end: first.id.getEnd(), value: 'request' }] : []),
    ...rest.map(({ id }) => {
      const list = [...id.parent.parent.getChildren()].flatMap((c) =>
        c.kind === ts.SyntaxKind.SyntaxList ? c.getChildren() : [],
      );
      const before = list[list.indexOf(id.parent) - 2];
      return { start: before?.getEnd() ?? id.getStart(), end: id.getEnd(), value: '' };
    }),
  ]);
}

/** `client: ApiClient = { apiFetch, apiSend }` → `client = callWith({ request })`. */
export const clientEdit = (decl: ts.VariableDeclaration): TextEdit => ({
  start: decl.getStart(),
  end: decl.getEnd(),
  value: `${decl.name.getText()} = callWith({ request })`,
});

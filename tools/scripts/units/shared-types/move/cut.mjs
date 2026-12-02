// Cuts one exported declaration, with its leading comments, out of a file's text.
import ts from 'typescript';

const isExported = (statement) =>
  (statement.modifiers ?? []).some((m) => m.kind === ts.SyntaxKind.ExportKeyword);

const namesOf = (statement) =>
  ts.isVariableStatement(statement)
    ? statement.declarationList.declarations.map((d) => d.name.getText())
    : [statement.name?.text];

const problems = (statement, name) => [
  [!statement, `${name} is not declared in this file`],
  [statement && namesOf(statement).length > 1, `${name} shares its statement with another name`],
];

const BLANK_LINE = /\n[^\S\n]*\n/;

/** Where the comments attached to the statement start: a blank line parts a comment from it. */
function attachedStart(text, statement, sf) {
  const ranges = ts.getLeadingCommentRanges(text, statement.getFullStart()) ?? [];
  return ranges.reduceRight(
    (start, range) => (BLANK_LINE.test(text.slice(range.end, start)) ? start : range.pos),
    statement.getStart(sf),
  );
}

const isTypeOnly = (statement) =>
  ts.isTypeAliasDeclaration(statement) || ts.isInterfaceDeclaration(statement);

/**
 * `{ text, declaration, typeOnly }`: the file without the statement, the statement on its own, and
 * whether it declares only a type.
 */
export function cutDeclaration(text, name) {
  const sf = ts.createSourceFile('x.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const statement = sf.statements.find((s) => isExported(s) && namesOf(s).includes(name));
  const [, problem] = problems(statement, name).find(([found]) => found) ?? [];
  if (problem) throw new Error(problem);
  const start = attachedStart(text, statement, sf);
  const rest = text.slice(0, start) + text.slice(statement.end);
  return {
    text: rest
      .replace(/^\s+/, '')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/\n+$/, '\n'),
    declaration: `${text.slice(start, statement.end)}\n`,
    typeOnly: isTypeOnly(statement),
  };
}

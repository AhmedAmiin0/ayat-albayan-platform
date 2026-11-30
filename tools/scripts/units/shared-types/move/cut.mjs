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

const commentStart = (text, statement) =>
  ts.getLeadingCommentRanges(text, statement.getFullStart())?.[0]?.pos;

/** `{ text, declaration }`: the file without the statement, and the statement on its own. */
export function cutDeclaration(text, name) {
  const sf = ts.createSourceFile('x.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const statement = sf.statements.find((s) => isExported(s) && namesOf(s).includes(name));
  const [, problem] = problems(statement, name).find(([found]) => found) ?? [];
  if (problem) throw new Error(problem);
  const start = commentStart(text, statement) ?? statement.getStart(sf);
  const rest = text.slice(0, statement.getFullStart()) + text.slice(statement.end);
  return {
    text: rest.replace(/^\s+/, '').replace(/\n{3,}/g, '\n\n'),
    declaration: `${text.slice(start, statement.end)}\n`,
  };
}

// Check (a) and (c) of docs/66 §1: vertical overflow classes and rail imports in one file.
import ts from 'typescript';
import { parse } from '../../../comment-only/source.mjs';

const VERTICAL = /(?:^|:)!?overflow-(?:y-)?(?:auto|scroll)!?$/;
const MAX_H = /(?:^|:)!?max-h-/;
const RAIL = new Set(['paneScroll', 'railThread']);

const STRINGS = new Set([
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.TemplateHead,
  ts.SyntaxKind.TemplateMiddle,
  ts.SyntaxKind.TemplateTail,
]);

function stringsOf(sf) {
  const found = [];
  const visit = (node) => {
    if (STRINGS.has(node.kind)) found.push(node);
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return found;
}

const lineOf = (sf, node) => sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;

function offendersIn(sf, node) {
  const tokens = node.text.split(/\s+/);
  const capped = tokens.some((t) => MAX_H.test(t)) ? ' with a max-h cap' : '';
  return tokens
    .filter((t) => VERTICAL.test(t))
    .map((t) => ({ line: lineOf(sf, node), why: `${t}${capped} scrolls inside the page` }));
}

/** Vertical scroll classes in any string of the file (check a). */
export const scrollClasses = (sf) => stringsOf(sf).flatMap((node) => offendersIn(sf, node));

/** paneScroll or railThread imports of the file (check c). */
export const railImports = (sf) =>
  sf.statements
    .filter(ts.isImportDeclaration)
    .flatMap((d) => d.importClause?.namedBindings?.elements ?? [])
    .filter((e) => RAIL.has((e.propertyName ?? e.name).text))
    .map((e) => ({ line: lineOf(sf, e), why: `imports ${e.name.text}, a two-pane chat class` }));

export const fileOffences = (text, path) => {
  const sf = parse(text, path);
  return [...scrollClasses(sf), ...railImports(sf)];
};

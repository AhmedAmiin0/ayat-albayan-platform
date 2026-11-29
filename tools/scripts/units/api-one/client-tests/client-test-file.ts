import ts from 'typescript';
import { lineOf } from '../ast.ts';
import { applyEdits } from '../../components/model/edits.ts';
import { findAll, parseFile } from '../../components/model/source.ts';
import type { FileResult, Found } from '../source/source.types.ts';
import { answerText } from './answers.ts';
import { assertEdits, callsEdits } from './assertions.ts';
import { clientEdit, declEdits, elementEdits } from './elements.ts';
import { groupBy } from './group.ts';
import { importEdits } from './imports.ts';
import { clientDecl, pairUses } from './uses.ts';
import type { Use } from './client-tests.types.ts';

type Of<K extends Use['kind']> = Extract<Use, { kind: K }>;

const ofKind = <K extends Use['kind']>(uses: readonly Use[], kind: K): Of<K>[] =>
  uses.filter((u): u is Of<K> => u.kind === kind);

const left = (node: ts.Node, reason: string): Found => ({
  line: lineOf(node),
  result: 'left',
  reason,
});

function answersDiffer(decls: readonly Of<'decl'>[]): Of<'decl'> | undefined {
  const texts = (group: Of<'decl'>[]) => new Set(group.map((d) => answerText(d.decl)));
  return groupBy(decls, (d) => d.decl.parent.parent.parent).find((g) => texts(g).size > 1)?.[0];
}

const OTHER = new Map([
  ['apiFetch', 'apiSend'],
  ['apiSend', 'apiFetch'],
]);
const KINDS = new Map([
  ['apiFetch', 'sends'],
  ['apiSend', 'reads'],
]);

const TESTS = new Set(['it', 'test']);

const isTestCall = (n: ts.Node): boolean =>
  ts.isCallExpression(n) && TESTS.has(n.expression.getText().split('.')[0] ?? '');

/** The it() or test() a use stands in, or the file. */
function testOf(node: ts.Node): ts.Node {
  const up = node.parent;
  return isTestCall(up) || ts.isSourceFile(up) ? up : testOf(up);
}

const assertedIn = (uses: readonly Use[], name: string, scope: ts.Node): boolean =>
  uses.some(
    (u) =>
      (u.kind === 'assert' || u.kind === 'calls') && u.id.text === name && testOf(u.id) === scope,
  );

/** One mock records both kinds, so the calls of one kind cannot be listed beside the other. */
function mixedCalls(uses: readonly Use[]): Found[] {
  return ofKind(uses, 'calls')
    .filter((u) => assertedIn(uses, OTHER.get(u.id.text) ?? '', testOf(u.id)))
    .map((u) => left(u.id, `${u.id.text}.mock.calls beside ${KINDS.get(u.id.text) ?? ''}`));
}

function refusals(uses: readonly Use[], decls: readonly Of<'decl'>[]): Found[] {
  const differ = answersDiffer(decls);
  const others = ofKind(uses, 'other').map((u) =>
    left(u.id, `${u.id.text} at line ${lineOf(u.id)}`),
  );
  return differ
    ? [left(differ.id, 'reads and sends answer differently')]
    : [...others, ...mixedCalls(uses)];
}

/**
 * A client-core test that hands a factory `{ apiFetch, apiSend }` built by hand asks the real
 * call() over one `request` mock instead (docs/62 part 3 §3b), so the pair can leave ApiClient;
 * its assertions match the one request by path, method and body. Any other use leaves the file.
 */
export function rewriteClientTests(path: string, text: string): FileResult {
  const sf = parseFile(path, text);
  const clients = findAll(sf, ts.isObjectLiteralExpression).flatMap((l) => clientDecl(l) ?? []);
  const uses = pairUses(sf);
  const decls = ofKind(uses, 'decl');
  const refused = refusals(uses, decls);
  if (clients.length === 0 || refused.length > 0)
    return { text, found: clients.length === 0 ? [] : refused };
  const edits = [
    ...declEdits(decls),
    ...elementEdits(ofKind(uses, 'element')),
    ...ofKind(uses, 'assert').flatMap((u) => assertEdits(u.id, u.call)),
    ...ofKind(uses, 'calls').flatMap((u) => callsEdits(u.id, u.lists)),
    ...clients.map(clientEdit),
    ...importEdits(sf, clients.length),
  ];
  const found = clients.map((d): Found => ({
    line: lineOf(d),
    result: 'rewritten',
    reason: d.name.getText(),
  }));
  return { text: applyEdits(text, edits), found };
}

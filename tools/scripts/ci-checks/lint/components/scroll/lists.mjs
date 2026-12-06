// Check (b) of docs/66 §1: a route's page tree shows at most one fill list at a time. A
// TabPanel, a ternary, a lookup table and `x && A` beside `!x && B` each show one branch, so
// they count as their largest branch.
import ts from 'typescript';
import { parse } from '../../../comment-only/source.mjs';
import { definer, importsOf } from './resolve.mjs';

const TABLE_DIR = 'apps/staff-web/src/components/data-table/';
const ROUTES = 'apps/staff-web/src/routes/';
// A dialog, drawer or sheet is a modal overlay with its own single scroller (docs/66 §1.4).
const OVERLAY = /(?:Dialog|Drawer|Sheet)$/;

const attr = (el, name) => el.attributes.properties.find((p) => p.name?.getText() === name);
const valueOf = (a) => a?.initializer?.getText();

const FILL = {
  DataTable: (el) => attr(el, 'fill') !== undefined && valueOf(attr(el, 'fill')) !== '{false}',
  TableBox: (el) => {
    const center = attr(el, 'center');
    return center === undefined || ![undefined, '{true}'].includes(valueOf(center));
  },
};

const isTag = (node) => ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node);
const openingOf = (node) => (ts.isJsxElement(node) ? node.openingElement : node);
const tagOf = (node) => (isTag(node) ? openingOf(node).tagName.getText() : '');
const isComponentProp = (node) =>
  ts.isPropertyAssignment(node) &&
  node.name.getText() === 'component' &&
  ts.isIdentifier(node.initializer);

/** `cond && X` as { key, negated, node }, or undefined. */
function guarded(child) {
  const e = ts.isJsxExpression(child) ? child.expression : undefined;
  const isAnd = e && ts.isBinaryExpression(e);
  if (!isAnd || e.operatorToken.kind !== ts.SyntaxKind.AmpersandAmpersandToken) return undefined;
  const text = e.left.getText().replace(/\s+/g, '');
  return { key: text.replace(/^!/, ''), negated: text.startsWith('!'), node: e.right };
}

const most = (ctx, nodes) => Math.max(0, ...nodes.map((n) => countNode(ctx, n)));
const sum = (ctx, nodes) => nodes.reduce((n, node) => n + countNode(ctx, node), 0);

function children(ctx, list) {
  const parts = list.map((child) => ({ child, g: guarded(child) }));
  const loose = parts.filter((p) => p.g === undefined).map((p) => p.child);
  const groups = Map.groupBy(
    parts.filter((p) => p.g !== undefined),
    (p) => p.g.key,
  );
  const side = (rows, negated) =>
    sum(
      ctx,
      rows.filter((r) => r.g.negated === negated).map((r) => r.g.node),
    );
  const branch = (rows) => Math.max(side(rows, false), side(rows, true));
  return sum(ctx, loose) + [...groups.values()].reduce((n, rows) => n + branch(rows), 0);
}

function child(ctx, name) {
  const target = ctx.imports.get(name);
  const file = target && definer(ctx.tree, target);
  return file === undefined || file.startsWith(TABLE_DIR) ? 0 : countFile(ctx, file);
}

const INNER = {
  [ts.SyntaxKind.JsxFragment]: (ctx, node) => children(ctx, [...node.children]),
  [ts.SyntaxKind.JsxElement]: (ctx, node) =>
    children(ctx, [...node.children]) + sum(ctx, [...node.openingElement.attributes.properties]),
};

const inner = (ctx, node) => INNER[node.kind]?.(ctx, node) ?? sum(ctx, node.getChildren(ctx.sf));

function tagged(ctx, node) {
  const tag = tagOf(node);
  if (OVERLAY.test(tag)) return 0;
  if (tag === 'TabPanel') return most(ctx, [...(node.children ?? [])]);
  const own = FILL[tag]?.(openingOf(node)) ? 1 : 0;
  const used = /^[A-Z]/.test(tag) && FILL[tag] === undefined ? child(ctx, tag) : 0;
  return own + inner(ctx, node) + used;
}

const KINDS = {
  [ts.SyntaxKind.ConditionalExpression]: (ctx, node) => most(ctx, [node.whenTrue, node.whenFalse]),
  [ts.SyntaxKind.ObjectLiteralExpression]: (ctx, node) => most(ctx, [...node.properties]),
  [ts.SyntaxKind.PropertyAssignment]: (ctx, node) =>
    isComponentProp(node) ? child(ctx, node.initializer.text) : countNode(ctx, node.initializer),
  [ts.SyntaxKind.JsxElement]: tagged,
  [ts.SyntaxKind.JsxSelfClosingElement]: tagged,
};

function countNode(ctx, node) {
  return (KINDS[node.kind] ?? inner)(ctx, node);
}

/** The most fill lists `file` shows at once; `seen` memoises files and breaks import cycles. */
function countFile({ tree, seen }, file) {
  if (seen.has(file)) return seen.get(file);
  seen.set(file, 0);
  const sf = parse(tree.read(file), file);
  const n = countNode({ tree, seen, sf, imports: importsOf(tree, file, sf) }, sf);
  seen.set(file, n);
  return n;
}

/** Route files whose page shows more than one fill list in one view. */
export function crowdedRoutes(tree) {
  const at = { tree, seen: new Map() };
  return tree.paths
    .filter((p) => p.startsWith(ROUTES) && p.endsWith('.tsx') && !/\.test\./.test(p))
    .map((path) => ({ path, lists: countFile(at, path) }))
    .filter((r) => r.lists > 1);
}

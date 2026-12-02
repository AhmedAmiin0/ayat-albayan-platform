// The pure-move gate's view of a source (pure-move-check.mjs): its module statements, the rest,
// and every module path, so two sources can be compared with their paths set aside.
import { samePath } from '../pure-move-paths.mjs';
import { sameButRenames } from '../pure-move-tokens.mjs';
import { facadeMoved } from './facade.mjs';

const Q = `(['"])[^'"\\n]*\\`;
const STATEMENTS = new RegExp(
  [
    `^[ \\t]*import\\s+(?:type\\s+)?(?:[\\w$]+\\s*,?\\s*)?(?:\\{[^}]*\\}|\\*\\s+as\\s+[\\w$]+)?\\s*from\\s*${Q}1[ \\t]*;?`,
    `^[ \\t]*export\\s+(?:type\\s+)?(?:\\{[^}]*\\}|\\*(?:\\s+as\\s+[\\w$]+)?)\\s*from\\s*${Q}2[ \\t]*;?`,
    `^[ \\t]*import\\s*${Q}3[ \\t]*;?`,
    `^[ \\t]*import\\s+[\\w$]+\\s*=\\s*require\\(\\s*${Q}4\\s*\\)[ \\t]*;?`,
  ].join('|'),
  'gm',
);
const SPEC = /(['"`])([^'"`\n]*)\1/;
const CALLS =
  /\b((?:vi|jest)\.(?:mock|doMock|unmock|doUnmock|importActual|importMock|requireActual|requireMock|createMockFromModule)|require(?:\.resolve)?|import)(\s*(?:<[^>]*>)?\(\s*)(['"`])([^'"`\n]*)\3/g;

const squash = (s) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/,\s*}/g, ' }')
    .replace(/{\s*/g, '{ ')
    .replace(/\s*}/g, ' }')
    .trim();

/** A source split into its module statements and the rest, with every module path pulled out. */
export function normalize(text) {
  const paths = [];
  const statements = (text.match(STATEMENTS) ?? []).map((st) => {
    paths.push(SPEC.exec(st)?.[2] ?? '');
    return squash(st.replace(SPEC, '"<path>"'));
  });
  const raw = text.replace(STATEMENTS, '').replace(CALLS, (_m, ...groups) => {
    const [name, open, , path] = groups;
    paths.push(path);
    return `${name}${open}"<path>"`;
  });
  return { statements, body: squash(raw), raw, paths };
}

const pathContext = (ctx) => ({
  from: ctx.from ?? 'x.ts',
  to: ctx.to ?? 'x.ts',
  table: ctx.table ?? new Map(),
  reexports: ctx.reexports,
});

/** The paths of mocks, requires and dynamic imports: same count, each naming the same file. */
function sameCalls(a, b, same) {
  const [calls, next] = [a.paths.slice(a.statements.length), b.paths.slice(b.statements.length)];
  return calls.length === next.length && calls.every((p, i) => same(p, next[i]));
}

/**
 * True when the only differences are module paths that still name the same (moved) file, and
 * literals changed by a rename (`ctx.subs`). `ctx`: { from, to, table, subs }.
 */
export function onlyPathsChanged(before, after, ctx = {}) {
  const a = normalize(before);
  const b = normalize(after);
  const c = pathContext(ctx);
  const same = (p, q = '') => p === q || samePath(c, p, q);
  if (!sameCalls(a, b, same)) return false;
  const renamed = { subs: ctx.subs ?? new Map(), from: c.from, to: c.to };
  if (a.body !== b.body && !sameButRenames(a.raw, b.raw, renamed)) return false;
  const sameStatements = JSON.stringify(a.statements) === JSON.stringify(b.statements);
  const kept = sameStatements && a.paths.every((p, i) => same(p, b.paths[i]));
  return kept || facadeMoved(a, b, { ...c, same, modules: ctx.modules });
}

/** A new barrel: an index file made only of `export … from` lines. */
export function isBarrel(file, text) {
  if (!/(^|\/)index\.tsx?$/.test(file)) return false;
  const rest = text.replace(STATEMENTS, '').trim();
  const lines = text.match(STATEMENTS) ?? [];
  return rest === '' && lines.length > 0 && lines.every((l) => /^\s*export\b/.test(l));
}

/** The module paths of a barrel's `export … from` lines (null when the file is not a barrel). */
export const barrelPaths = (file, text) =>
  text && isBarrel(file, text) ? normalize(text).paths : null;

import { describe, expect, it } from 'vitest';

// docs/73 «Web main bundle grows ≤ 5 KB gz»: the room reaches the page UI only through a dynamic
// import, so no static import chain from the room may enter mushaf/stage or mushaf/panel.

const SOURCES: Record<string, string> = import.meta.glob(
  ['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}', '!/src/**/tests/**'],
  { query: '?raw', import: 'default', eager: true },
);
const ROOM = '/src/classroom/room/components/ClassroomRoom/ClassroomRoom.tsx';
const STATIC = /^(?:import|export)\s+(?!type\b)[^'"]*?from\s+'([^']+)'/gm;
const LAZY = /^\/src\/classroom\/room\/mushaf\/(?:stage|panel)\//;

const parentOf = (file: string): string => file.slice(0, file.lastIndexOf('/'));

function normal(path: string): string {
  const parts: string[] = [];
  path.split('/').forEach((p) => (p === '..' ? parts.pop() : p !== '.' && parts.push(p)));
  return parts.join('/');
}

function baseOf(spec: string, from: string): string | null {
  if (spec.startsWith('@ab/web-kit/')) return `/src/${spec.slice('@ab/web-kit/'.length)}`;
  return spec.startsWith('.') ? normal(`${parentOf(from)}/${spec}`) : null;
}

function resolve(spec: string, from: string): string[] {
  const base = baseOf(spec, from);
  if (base === null) return [];
  return [`${base}.ts`, `${base}.tsx`, `${base}/index.ts`].filter((f) => f in SOURCES).slice(0, 1);
}

const importsOf = (file: string): string[] =>
  [...(SOURCES[file] ?? '').matchAll(STATIC)].flatMap(([, spec = '']) => resolve(spec, file));

function staticGraph(entry: string): Set<string> {
  const seen = new Set<string>();
  const queue = [entry];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (!seen.has(file)) queue.push(...importsOf(file));
    seen.add(file);
  }
  return seen;
}

describe('the shared page UI is its own chunk', () => {
  it('the room imports no page UI statically', () => {
    const files = [...staticGraph(ROOM)];
    expect(files).toContain('/src/classroom/room/mushaf/room/MushafSlot/mushaf-stage.lazy.ts');
    expect(files.filter((f) => LAZY.test(f))).toEqual([]);
  });

  it('the stage itself is loaded with a dynamic import', () => {
    const lazy = SOURCES['/src/classroom/room/mushaf/room/MushafSlot/mushaf-stage.lazy.ts'];
    expect(lazy).toContain("await import('@ab/web-kit/classroom/room/mushaf/stage/MushafStage')");
  });
});

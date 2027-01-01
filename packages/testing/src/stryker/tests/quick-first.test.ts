import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { createVitest, type Vitest } from 'vitest/node';
import { QuickFirst } from '../quick-first';

const root = mkdtempSync(join(tmpdir(), 'quick-first-'));
let ctx: Vitest;

beforeAll(async () => {
  ctx = await createVitest({ root, config: false, watch: false });
});
afterAll(() => ctx.close());

const orderOf = async (names: readonly string[]) => {
  const project = ctx.getRootProject();
  const files = names.map((name) => project.createSpecification(join(root, name)));
  const sorted = await new QuickFirst(ctx).sort(files);
  return sorted.map(({ moduleId }) => moduleId.slice(root.length + 1));
};

it('runs the one that was red last, then the shortest', async () => {
  const past = new Map([
    [':slow.test.ts', { failed: false, duration: 20_000 }],
    [':quick.test.ts', { failed: false, duration: 12 }],
    [':red.test.ts', { failed: true, duration: 900 }],
  ]);
  vi.spyOn(ctx.cache, 'getFileTestResults').mockImplementation((key) => past.get(key));
  expect(await orderOf(['slow.test.ts', 'quick.test.ts', 'red.test.ts'])).toEqual([
    'red.test.ts',
    'quick.test.ts',
    'slow.test.ts',
  ]);
});

it('leaves a file for the end that nothing is known of, or that a red test before it skipped', async () => {
  const past = new Map([
    [':skipped.test.ts', { failed: false, duration: 0 }],
    [':slow.test.ts', { failed: false, duration: 20_000 }],
  ]);
  vi.spyOn(ctx.cache, 'getFileTestResults').mockImplementation((key) => past.get(key));
  expect(await orderOf(['new.test.ts', 'skipped.test.ts', 'slow.test.ts'])).toEqual([
    'slow.test.ts',
    'new.test.ts',
    'skipped.test.ts',
  ]);
});

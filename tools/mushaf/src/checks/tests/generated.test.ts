import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { MUSHAF_SET } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { PUBLIC_DIRS, REPO_ROOT, SET_MODULE, setModule } from '../../output/index.ts';
import { bundle } from '../load.ts';

const names = [...bundle.files.keys()].sort();

describe.each(PUBLIC_DIRS)('committed set in %s', (dir) => {
  const root = join(REPO_ROOT, dir);

  it('holds only the current set', () => {
    expect(existsSync(root) ? readdirSync(root) : []).toEqual([bundle.set]);
  });

  it('holds exactly the generated files, byte for byte', () => {
    const folder = join(root, bundle.set);
    expect(existsSync(folder) ? readdirSync(folder).sort() : []).toEqual(names);
    const stale = names.filter((name) => {
      const file = join(folder, name);
      return !existsSync(file) || !readFileSync(file).equals(bundle.files.get(name) ?? Buffer.of());
    });
    expect(stale).toEqual([]);
  });
});

describe('set name', () => {
  it('is the one the shared package exports', () => {
    expect(MUSHAF_SET).toBe(bundle.set);
    expect(readFileSync(join(REPO_ROOT, SET_MODULE), 'utf8')).toBe(setModule(bundle.set));
  });
});

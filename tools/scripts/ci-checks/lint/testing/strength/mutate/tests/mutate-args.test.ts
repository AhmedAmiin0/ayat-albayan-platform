import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fit, mutateArgs } from '../mutate-args.ts';

const part = (file: string, changed: number[]) => ({ file, added: false, whole: false, changed });
const whole = (file: string, added: boolean) => ({ file, added, whole: true, changed: [] });

test('a new file is mutated whole, an old one only where it changed', () => {
  const changes = [whole('a.ts', true), part('b.ts', [3, 4, 5, 9]), whole('c.ts', false)];
  assert.deepEqual(mutateArgs(changes), ['a.ts', 'b.ts:3-5', 'b.ts:9-9', 'c.ts']);
});

test('what does not fit a pull request is left to the night, the small ones go first', () => {
  const size = (file: string): number => ({ 'big.ts': 90, 'new.ts': 30 })[file] ?? 0;
  const changes = [whole('big.ts', true), whole('new.ts', true), part('b.ts', [1, 2])];
  const { now, later } = fit(changes, size, 40);
  assert.deepEqual(
    now.map(({ file }) => file),
    ['b.ts', 'new.ts'],
  );
  assert.deepEqual(
    later.map(({ file }) => file),
    ['big.ts'],
  );
});

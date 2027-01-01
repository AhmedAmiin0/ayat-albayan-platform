import assert from 'node:assert/strict';
import { test } from 'node:test';
import { linksSchema, outsideSchema } from '../answers.schemas.ts';

test('the links: how many keys there are, and what was found for each', () => {
  const text = 'keys|3\npublic.a.a_b_fkey|s|0\npublic.odd|name.key|f|12\npublic.a.k|p|0\n';
  assert.deepEqual(linksSchema.parse(text), {
    keys: 3,
    links: [
      { name: 'public.a.a_b_fkey', simple: true, orphans: 0 },
      { name: 'public.odd|name.key', simple: false, orphans: 12 },
      { name: 'public.a.k', simple: false, orphans: 0 },
    ],
  });
});

test('links without the first line, or with half a line, are no answer', () => {
  for (const text of ['', '\n', 'a.b.c|s|0\n', 'keys|\n', 'keys|1\na.b.c|s|\n', 'keys|1\na.b.c|s'])
    assert.equal(linksSchema.safeParse(text).success, false, text);
});

test('the things outside the copy: kind, name, and whether it is there', () => {
  assert.deepEqual(outsideSchema.parse('bucket|chat|media|t\npolicy|watch|f\nbucket|a|true\n'), [
    { kind: 'bucket', name: 'chat|media', found: true },
    { kind: 'policy', name: 'watch', found: false },
    { kind: 'bucket', name: 'a', found: true },
  ]);
  for (const text of ['bucket|t', 'bucket|a|', 'bucket|a|yes', 'ERROR'])
    assert.equal(outsideSchema.safeParse(text).success, false, text);
});

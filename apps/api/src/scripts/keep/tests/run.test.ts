import { expect, it } from 'vitest';
import { run } from '@/scripts/keep/index';
import { academy, serverOf, type Academy } from './keep.fakes';

const env = { SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'k' };

interface Given {
  tables?: Academy;
  stdin?: string;
}

const ran = (argv: string[], { tables = academy(), stdin = '' }: Given = {}) =>
  run({ argv, env, stdin: () => Promise.resolve(stdin), base: serverOf(tables) });

it('compare reads what record wrote and ends with 0', async () => {
  const { code, out: stdin, err } = await ran(['record']);
  expect({ code, err }).toEqual({ code: 0, err: '' });
  const out = expect.stringMatching(/^same: \d+ checked\n$/);
  expect(await ran(['compare'], { stdin })).toEqual({ code: 0, out, err: '' });
});

it('ends with 1 when something differs, and names it', async () => {
  const { out: stdin } = await ran(['record']);
  const tables = { ...academy(), custom_config: [{ key: 'promo', value: 'x', is_public: true }] };
  const out = 'new custom_config/promo/value\nnew custom_config/promo/is_public\n';
  expect(await ran(['compare'], { tables, stdin })).toEqual({ code: 1, out, err: '' });
});

it.each([
  ['no record', ['compare'], 'keep failed: this is not a record of `keep record`\n'],
  ['no step', [], 'keep failed: say one of: record, compare\n'],
])('ends with 2 and one line on %s', async (_case, argv, err) => {
  expect(await ran(argv)).toEqual({ code: 2, out: '', err });
});

it('ends with 2 and the name of a setting that is missing', async () => {
  const input = { argv: ['record'], env: {}, stdin: () => Promise.resolve('') };
  const { code, err } = await run(input);
  expect([code, err]).toEqual([
    2,
    expect.stringMatching(/^keep failed: wrong settings: .*SUPABASE_URL/),
  ]);
});

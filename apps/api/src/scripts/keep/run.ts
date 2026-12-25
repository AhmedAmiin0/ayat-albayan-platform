import { loadEnv } from '@/config/env/env';
import { parseKeepArgs } from './args';
import { compare, reasonOf, record } from './keep';
import type { Ending, KeepStepName, RunInput } from './keep.types';

const STEPS: Record<KeepStepName, (input: RunInput) => Promise<Ending>> = {
  record: async ({ env, base }) => ({ code: 0, out: await record(loadEnv(env), base), err: '' }),
  compare: async ({ env, stdin, base }) => {
    const before = await stdin();
    const { same, lines } = await compare({ env: loadEnv(env), before }, base);
    return { code: same ? 0 : 1, out: `${lines.join('\n')}\n`, err: '' };
  },
};

/** One step from its command line to what it prints: 0 = same, 1 = differs, 2 = could not tell. */
export async function run(input: RunInput): Promise<Ending> {
  try {
    return await STEPS[parseKeepArgs(input.argv)](input);
  } catch (e) {
    return { code: 2, out: '', err: `keep failed: ${reasonOf(e)}\n` };
  }
}

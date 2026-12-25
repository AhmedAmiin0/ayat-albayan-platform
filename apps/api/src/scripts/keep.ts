import { text } from 'node:stream/consumers';
import { Logger } from '@nestjs/common';
import { loadEnv } from '@/config/env/env';
import { compare, parseKeepArgs, reasonOf, record, type KeepStepName } from './keep/index';

// Inside a container that serves the api (docs/09 «Before and after a fill»):
//   node dist/scripts/keep.js record  > before.json    check sums of what people read
//   node dist/scripts/keep.js compare < before.json    names what differs since, never a value
// Exit 0 = same, 1 = something differs, 2 = could not tell.

interface Ending {
  out: string;
  code: number;
}

const STEPS: Record<KeepStepName, () => Promise<Ending>> = {
  record: async () => ({ out: await record(loadEnv(process.env)), code: 0 }),
  compare: async () => {
    const before = await text(process.stdin);
    const { same, lines } = await compare({ env: loadEnv(process.env), before });
    return { out: `${lines.join('\n')}\n`, code: same ? 0 : 1 };
  },
};

const main = async (): Promise<Ending> => STEPS[parseKeepArgs(process.argv.slice(2))]();

// The logger writes to the standard output, and there it would end up inside the record.
Logger.overrideLogger(false);

main()
  .then(({ out, code }) => {
    process.exitCode = code;
    process.stdout.write(out);
  })
  .catch((e: unknown) => {
    process.exitCode = 2;
    process.stderr.write(`keep failed: ${reasonOf(e)}\n`);
  });

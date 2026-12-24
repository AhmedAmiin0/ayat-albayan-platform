import { loadEnv } from '@/config/env/env';
import { reasonOf, rowCheck } from './row-check/row-check';

// deploy/staging/roll.sh runs it in the new image, with the server's .env, before it replaces any
// container (docs/09 «Deploy roll»): node dist/scripts/row-check.js

const main = async (): Promise<void> => rowCheck(loadEnv(process.env));

// process.exit, not exitCode: an open connection must not hold up a deploy.
main().then(
  () => {
    process.stdout.write('row check: one row read\n');
    process.exit(0);
  },
  (e: unknown) => {
    process.stderr.write(`row check failed: ${reasonOf(e)}\n`);
    process.exit(1);
  },
);

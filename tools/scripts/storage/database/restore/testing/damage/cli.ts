// Usage: WORK=… TARGET_URL=… node --import tsx cli.ts, after a restore that is compared and green.
// Breaks the restored database in every way of the list and demands that each is seen.
import { readFileSync } from 'node:fs';
import { environmentSchema } from './environment.schemas.ts';
import { DAMAGES } from './list.ts';
import { thisMachine } from './programs.ts';
import { runDamages } from './run.ts';

const HELPERS = readFileSync(new URL('keep.sql', import.meta.url), 'utf8');
const programs = thisMachine(
  environmentSchema.parse(process.env),
  new URL('../..', import.meta.url).pathname,
);

const ready = programs.sql(HELPERS);
if (ready.status !== 0) throw new Error(`the helpers of the damages cannot be made: ${ready.log}`);
process.exitCode = runDamages(DAMAGES, programs, (line) => console.log(line)) ? 0 : 1;

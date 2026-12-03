// Entry point: node --env-file-if-exists=.env src/cli.ts <command> (see cli.args.ts USAGE).
// Prints counts and file paths only — never row contents.
import { outPath, readJson } from './cache.ts';
import { cacheSchemas } from './cache-schemas/cache.schemas.ts';
import { type CliArgs, type Command, parseCli } from './cli.args.ts';
import { planOrApply, validate } from './cli.commands.ts';
import { writeReview } from './report/review.ts';
import { crmReaderFromEnv } from './sources/crm.ts';
import { extractCrm } from './sources/extract-crm.ts';
import { extractSheets } from './sources/extract-sheets.ts';

async function extractSheetsRun(args: CliArgs): Promise<void> {
  const m = await extractSheets({ zip: args.zip });
  console.log(
    `extracted ${Object.values(m.rows).reduce((a, b) => a + b, 0)} rows from ${m.zip}`,
    m.rows,
  );
}

async function extractCrmRun(args: CliArgs): Promise<void> {
  console.log(
    'CRM rows',
    await extractCrm({ reader: crmReaderFromEnv(process.env), since: args.since }),
  );
}

async function reviewRun(): Promise<void> {
  const plan = readJson(outPath.plan(), undefined, cacheSchemas.plan);
  if (!plan) throw new Error('No out/plan.json: run dry-run first');
  await writeReview(plan, outPath.review());
  console.log(`review → ${outPath.review()}`);
}

const RUNS: Readonly<Record<Command, (args: CliArgs) => Promise<void>>> = {
  'extract-sheets': extractSheetsRun,
  'extract-crm': extractCrmRun,
  'dry-run': (args) => planOrApply(args, false),
  apply: (args) => planOrApply(args, true),
  validate,
  review: reviewRun,
};

Promise.resolve()
  .then(() => {
    const args = parseCli(process.argv.slice(2));
    return RUNS[args.command](args);
  })
  .catch((err: unknown) => {
    console.error(err instanceof Error ? err.message : err);
    process.exitCode = 1;
  });

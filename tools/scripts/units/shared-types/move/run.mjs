// pnpm shared-types:move --plan <file.json> [--write]: one domain's moves (docs/62 part 3 §4).
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { readJson } from '../../../ci-checks/lint/json-file.mjs';
import { isMoveSource, readTree } from '../files.mjs';
import { runMoveCli } from './cli.mjs';
import { planSchema } from './plan.mjs';

const cwd = process.cwd();
process.exitCode = runMoveCli(process.argv.slice(2), {
  log: (line) => console.log(line),
  readFiles: () => readTree(cwd, isMoveSource),
  readPlan: (file) => readJson(join(cwd, file), planSchema),
  writeFile: (path, text) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  },
});

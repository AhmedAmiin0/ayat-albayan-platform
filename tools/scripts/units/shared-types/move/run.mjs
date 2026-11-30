// pnpm shared-types:move --plan <file.json> [--write]: one domain's moves (docs/62 part 3 §4).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { readTree } from '../files.mjs';
import { runMoveCli } from './cli.mjs';

const cwd = process.cwd();
process.exitCode = runMoveCli(process.argv.slice(2), {
  log: (line) => console.log(line),
  readFiles: () => readTree(cwd),
  readPlan: (file) => JSON.parse(readFileSync(join(cwd, file), 'utf8')),
  writeFile: (path, text) => {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  },
});

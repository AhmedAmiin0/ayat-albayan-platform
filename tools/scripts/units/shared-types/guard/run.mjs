// pnpm guard:shared-types: no app keeps a type, enum or object that belongs in a package.
import { readTree } from '../files.mjs';
import { runGuard } from './cli.mjs';

const cwd = process.cwd();
process.exitCode = runGuard({
  log: (line) => console.log(line),
  readFiles: () => readTree(cwd),
});

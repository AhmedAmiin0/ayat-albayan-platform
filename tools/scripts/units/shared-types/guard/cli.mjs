// The guard's verdict and output; the tree reader and the log come in, so tests run it.
import { buildReport } from '../build.mjs';
import { failureLines, guardFailures } from './failures.mjs';

const HINT = 'move it to its home and import it from there: pnpm shared-types:move --plan <file>';
const plural = (n) => `${n} failure${n === 1 ? '' : 's'}`;

/** Exit code: 0 when nothing fails, 1 for a failure or a file the guard cannot parse. */
export function runGuard({ log, readFiles }) {
  const report = buildReport(readFiles());
  const failures = guardFailures(report);
  const unparsed = report.unparsed.map((u) => `  not parsed: ${u.path}: ${u.error}`);
  const count = failures.length + unparsed.length;
  log(`shared-types: ${plural(count)} (docs/62 part 3 §4)`);
  [...failureLines(failures), ...unparsed].forEach((line) => log(line));
  const hint = failures.length > 0 ? [HINT] : [];
  hint.forEach((line) => log(line));
  return Number(count > 0);
}

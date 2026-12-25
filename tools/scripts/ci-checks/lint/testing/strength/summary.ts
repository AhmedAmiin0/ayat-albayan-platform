import { appendFileSync } from 'node:fs';

/** Prints a table, also on the run's summary page when there is one (GitHub Actions). */
export function writeSummary(title: string, lines: readonly string[]): void {
  const text = lines.join('\n');
  console.log(text);
  const page = process.env.GITHUB_STEP_SUMMARY;
  if (page !== undefined) appendFileSync(page, `### ${title}\n\n${text}\n\n`);
}

// Usage (repo root): node <this file> <workspace>
// After a workspace's mutation run: names every file below the limit on the run's summary page. The
// workspace passes on its total, which can hide a weak file.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { writeSummary } from './summary.ts';
import { weakFiles, weakReport } from './mutate/weak-files.ts';

const workspace = process.argv[2] ?? '.';
const report = join(workspace, 'reports/mutation/mutation.json');
const json: unknown = JSON.parse(readFileSync(report, 'utf8'));
writeSummary(workspace, weakReport(weakFiles(json)));

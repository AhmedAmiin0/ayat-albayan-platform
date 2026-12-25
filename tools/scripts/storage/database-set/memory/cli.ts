// cli.ts <samples> <states>: writes the table of the memory of each part, for the run's summary,
// and ends red when a part was near its limit, killed, started again or never measured.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { limitsOf, memoryTable, peaks, troubles } from './index.ts';

const COMPOSE = new URL('../../../../../deploy/database/compose.yml', import.meta.url);
const [samples = '', states = ''] = process.argv.slice(2);

const read = (file: string): string => readFileSync(file, 'utf8');
const limits = limitsOf(parse(read(fileURLToPath(COMPOSE)), { merge: true }));
const parts = peaks(read(samples), limits);
const told = troubles(parts, read(states), limits);

console.log(memoryTable(parts));
for (const trouble of told) console.error(`::error::${trouble}`);
process.exitCode = told.length > 0 ? 1 : 0;

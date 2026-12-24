// cli.ts <report.json> <spec files…>: red when one of them, or one test of the set's own two, did
// not run.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { missing } from './index.ts';

const isOwn = (file: string): boolean => file.startsWith('database-set');
const [report = '', ...files] = process.argv.slice(2);

// Node's own JSON loader; zod checks what it read.
const read: unknown = createRequire(import.meta.url)(resolve(report));
const told = missing(read, {
  journeys: files.filter((file) => !isOwn(file)),
  own: files.filter((file) => isOwn(file)),
});

for (const line of told) console.error(`::error::${line}`);
if (files.length === 0) console.error('::error::no spec file was named');
process.exitCode = told.length > 0 || files.length === 0 ? 1 : 0;

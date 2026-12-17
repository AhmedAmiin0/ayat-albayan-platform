// pnpm mushaf:generate: rebuilds the page files and the set name from the pinned sources.
import { join } from 'node:path';
import { buildBundle } from './bundle/index.ts';
import { REPO_ROOT, SOURCE_DIR, writeBundle } from './output/index.ts';
import { readSources } from './source/index.ts';

const bundle = buildBundle(readSources(join(REPO_ROOT, SOURCE_DIR)));
writeBundle(bundle, REPO_ROOT);
const summary = `${bundle.pages.length} pages, ${bundle.files.size} files`;
process.stdout.write(`mushaf set ${bundle.set}: ${summary}\n`);

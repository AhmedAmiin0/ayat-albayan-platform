// Writes the web apps' Digital Asset Links files from the shared links table (docs/72 Part 6);
// Caddy serves them as static files. Each app's drift test fails until this has run again. The
// files are then formatted, so the repo's format check passes on them.
// Usage: pnpm links:assetlinks
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assetLinksJson } from '../../../packages/shared/src/schemas/links/index.ts';

const root = fileURLToPath(new URL('../../..', import.meta.url));

const FILES = [
  ['apps/staff-web/public/.well-known/assetlinks.json', 'app.ayatalbayan.com'],
  ['apps/family-web/public/.well-known/assetlinks.json', 'family.ayatalbayan.com'],
];

for (const [path, host] of FILES) {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, assetLinksJson(host));
  console.log(`wrote ${path} (${host})`);
}
execFileSync(
  join(root, 'node_modules/.bin/oxfmt'),
  FILES.map(([path]) => join(root, path)),
  {
    stdio: 'inherit',
  },
);

// cli.ts <folder>: writes keys.env (for compose.yml) and status.json (for the journeys) there.
import { writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeKeys } from './index.ts';

const ROOT = fileURLToPath(new URL('../../../../../', import.meta.url));
const ADDRESS = { api: 'http://127.0.0.1:54321', database: 54322 };

const folder = process.argv[2] ?? '';
const inCheckout = !relative(ROOT, resolve(folder)).startsWith('..');
if (!folder || inCheckout) {
  console.error('::error::the keys need a folder outside the checkout: cli.ts <folder>');
  process.exit(1);
}

const { env, status, secrets } = makeKeys(ADDRESS);
if (process.env.GITHUB_ACTIONS) for (const value of secrets) console.log(`::add-mask::${value}`);

const lines = Object.entries(env).map(([name, value]) => `${name}=${value}\n`);
const forOwner = { mode: 0o600, flag: 'wx' };
writeFileSync(join(folder, 'keys.env'), lines.join(''), forOwner);
writeFileSync(join(folder, 'status.json'), `${JSON.stringify(status)}\n`, forOwner);
console.log('the keys of this set are made: keys.env and status.json');

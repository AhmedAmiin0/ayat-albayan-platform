import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import type { LocalStatus } from './local-status.schemas.ts';
import { localStatusSchema } from './local-status.schemas.ts';

const decodeJson: (text: string) => unknown = JSON.parse;
const COMMAND = 'pnpm --silent --filter @ab/db exec supabase status -o json';

const askCli = (env: NodeJS.ProcessEnv): string => execSync(COMMAND, { encoding: 'utf8', env });

/** The local database: from the file SUPABASE_STATUS_FILE names (our own set), else the CLI's. */
export function readLocalStatus(env: NodeJS.ProcessEnv): LocalStatus {
  const file = env.SUPABASE_STATUS_FILE;
  const text = file ? readFileSync(file, 'utf8') : askCli(env);
  const read = localStatusSchema.safeParse(decodeJson(text.slice(text.indexOf('{'))));
  if (read.success) return read.data;
  const missing = read.error.issues.map(({ path }) => path.join('.')).join(', ');
  throw new Error(`the status of the local database has no ${missing}`);
}

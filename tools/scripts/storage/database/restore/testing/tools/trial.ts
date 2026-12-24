// A trial of tools.sh: every program that would reach the network or the machine is a stand-in.
import { runRestore } from '../run-restore.ts';
import type { RestoreRun } from '../run-restore.types.ts';
import { RELEASE, SUDO, VERSION } from './stand-ins.ts';

export const tools = (
  env: Readonly<Record<string, string>>,
  programs: Readonly<Record<string, string>> = {},
): RestoreRun =>
  runRestore('../tools.sh', {
    env: { GITHUB_ENV: '', ...env },
    programs: {
      sudo: SUDO,
      pg_dump: VERSION,
      uname: 'echo x86_64',
      curl: RELEASE,
      // The sum that is asked for, and the answer that the file has it.
      sha256sum: 'cat > "$TRIAL/sum"',
      age: 'echo v1.4.0',
      'age-keygen': 'echo v1.4.0',
      ...programs,
    },
  });

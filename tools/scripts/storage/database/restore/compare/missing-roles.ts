import type { DumpEntry } from '../dump-text/index.ts';
import type { LeftOut } from './compare.types.ts';

const RIGHTS = new Set(['ACL', 'DEFAULT ACL']);
const READS =
  /^(?:ALTER DEFAULT PRIVILEGES [^\n]* )?GRANT (?:SELECT|USAGE)(?:,(?:SELECT|USAGE))* ON [^\n]* TO ("?)([^\s"]+)\1;$/;

interface Kept {
  readonly entries: readonly DumpEntry[];
  readonly leftOut: LeftOut;
}

/**
 * The copy without the rights to read of roles that the restored database does not have. No copy
 * holds a role: a person makes it again by hand, and until then nobody can give it its rights.
 */
export function withoutMissingRoles(copy: readonly DumpEntry[], roles: readonly string[]): Kept {
  const here = new Set(roles);
  const missing: string[] = [];
  const stays = (line: string): boolean => {
    const role = READS.exec(line)?.[2];
    if (role === undefined || here.has(role)) return true;
    missing.push(role);
    return false;
  };
  const entries = copy.flatMap((entry) => {
    if (!RIGHTS.has(entry.type)) return [entry];
    // A right that another role than the owner gave keeps its two lines around, and so stays red.
    const body = entry.body.split('\n').filter(stays).join('\n');
    return body === '' ? [] : [{ ...entry, body }];
  });
  return { entries, leftOut: { rights: missing.length, roles: new Set(missing).size } };
}

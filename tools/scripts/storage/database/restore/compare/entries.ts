import { z } from 'zod';
import type { DumpEntry } from '../dump-text/index.ts';
import type { Allowed, Comparison, Pair } from './compare.types.ts';
import { type DifferenceKind, type Fault, faultSchema } from './difference.schemas.ts';
import { ofEntry } from './names/index.ts';

const KINDS: ReadonlyMap<string, DifferenceKind> = new Map([
  ['ACL', 'rights'],
  ['DEFAULT ACL', 'rights'],
  ['POLICY', 'policies'],
  ['ROW SECURITY', 'row_security'],
  ['TRIGGER', 'triggers'],
  ['FK CONSTRAINT', 'link_rules'],
]);

export const kindOf = (type: string): DifferenceKind => KINDS.get(type) ?? 'structure';

// The hosted project and the local image make the schema auth themselves and may differ in it.
// These four decide who sees which row and which links hold, so they count there as well.
const RED_IN_AUTH = new Set(['TRIGGER', 'POLICY', 'ROW SECURITY', 'FK CONSTRAINT']);

/** A schema stands in no schema, but it and its rights belong to itself. */
const homeOf = ({ schema, name }: DumpEntry): string =>
  schema === '-' ? name.replace(/^SCHEMA /, '') : schema;

const FAULTS = z.record(faultSchema, z.string()).readonly().decode({
  missing: 'missing',
  extra: 'only in the restored database',
  different: 'different',
});

/** The rights that a role gives to later objects have one name for all roles. */
const keyOf = ({ type, schema, name, owner }: DumpEntry): string =>
  JSON.stringify([type, schema, name, type === 'DEFAULT ACL' ? owner : '']);

function byKey(entries: readonly DumpEntry[]): Map<string, DumpEntry[]> {
  const out = new Map<string, DumpEntry[]>();
  for (const entry of entries) {
    const key = keyOf(entry);
    out.set(key, [...(out.get(key) ?? []), entry]);
  }
  return out;
}

const textOf = (entries: readonly DumpEntry[]): string =>
  JSON.stringify(entries.map(({ body }) => body).sort());

function faultOf(copy: readonly DumpEntry[], target: readonly DumpEntry[]): Fault | null {
  if (target.length === 0) return 'missing';
  if (copy.length === 0) return 'extra';
  return textOf(copy) === textOf(target) ? null : 'different';
}

interface Found {
  readonly entry: DumpEntry;
  readonly fault: Fault;
}

function differencesOf({ copy, target }: Pair<readonly DumpEntry[]>): Found[] {
  const [ours, theirs] = [byKey(copy), byKey(target)];
  return [...new Set([...ours.keys(), ...theirs.keys()])].flatMap((key) => {
    const [here, there] = [ours.get(key) ?? [], theirs.get(key) ?? []];
    const fault = faultOf(here, there);
    const [entry] = [...here, ...there];
    return fault === null || entry === undefined ? [] : [{ entry, fault }];
  });
}

/** The names of these rules begin with their table. */
const tableOf = ({ name }: DumpEntry): string => name.split(' ')[0] ?? '';

/** A newer sign-in server brings whole tables; their rules are no rule too many on ours. */
function redness(copy: readonly DumpEntry[]): (found: Found) => boolean {
  const inAuth = copy.filter(({ type, schema }) => type === 'TABLE' && schema === 'auth');
  const known = new Set(inAuth.map(({ name }) => name));
  return ({ entry, fault }) =>
    homeOf(entry) !== 'auth' ||
    (RED_IN_AUTH.has(entry.type) && (fault !== 'extra' || known.has(tableOf(entry))));
}

const allows =
  ({ entry, fault }: Found) =>
  (one: Allowed): boolean =>
    one.fault === fault &&
    one.type === entry.type &&
    one.schema === entry.schema &&
    one.name === entry.name;

/** The objects of both schema texts: rules, rights and everything that carries them. */
export function compareEntries(
  pair: Pair<readonly DumpEntry[]>,
  allowed: readonly Allowed[],
): Pick<Comparison, 'differences' | 'counted' | 'allowed'> {
  const found = differencesOf(pair);
  const open = found.filter((one) => !allowed.some(allows(one)));
  const isRed = redness(pair.copy);
  return {
    differences: open.filter(isRed).map(({ entry, fault }) => ({
      kind: kindOf(entry.type),
      subject: ofEntry(entry),
      fault: FAULTS[fault],
    })),
    counted: open
      .filter((one) => !isRed(one))
      .map(({ entry, fault }) => ({ type: entry.type, fault })),
    allowed: found.length - open.length,
  };
}

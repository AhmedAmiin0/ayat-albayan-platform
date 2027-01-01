import { Red } from '../dump-text/index.ts';
import { ALLOWED } from './allowed.ts';
import type { LinkCheck, OutsideCheck } from './answers.schemas.ts';
import type { Allowed, Comparison, Difference, Inputs, Totals } from './compare.types.ts';
import { differenceKindSchema } from './difference.schemas.ts';
import { compareEntries, kindOf } from './entries.ts';
import { withoutMissingRoles } from './missing-roles.ts';
import { ofLink, ofThing } from './names/index.ts';
import { comparedNames, compareRows, isCounter, newInAuth } from './rows.ts';

/** The rows were loaded with every check switched off, so a broken link came in silently. */
function linkFault({ name, simple, orphans }: LinkCheck): Difference[] {
  const fault = simple ? 'points at rows that are not there' : 'is not MATCH SIMPLE: not checked';
  return simple && orphans === 0 ? [] : [{ kind: 'links', subject: ofLink(name), fault }];
}

const outsideFault = ({ kind, name, found }: OutsideCheck): Difference[] =>
  found ? [] : [{ kind: 'outside', subject: ofThing(kind, name), fault: 'missing' }];

function totalsOf({ rows, entries, links, outside }: Inputs): Totals {
  const names = comparedNames(rows.copy);
  const rights = entries.copy.filter(({ type }) => kindOf(type) === 'rights').length;
  return {
    tables: names.filter((name) => !isCounter(name)).length,
    rows: names.reduce((sum, name) => sum + (rows.copy[name]?.rows ?? 0), 0),
    counters: names.filter(isCounter).length,
    links: links.length,
    rights,
    rules: entries.copy.length - rights,
    outside: outside.length,
  };
}

const NEEDED = ['tables', 'rows', 'links', 'rights', 'rules', 'outside'] as const;

const order = ({ kind }: Difference): number => differenceKindSchema.options.indexOf(kind);

/** Everything that the restored database has in another way than the copy of the night. */
export function compare(inputs: Inputs, allow: readonly Allowed[] = ALLOWED): Comparison {
  const totals = totalsOf(inputs);
  const nothing = NEEDED.filter((what) => totals[what] === 0);
  if (nothing.length > 0) throw new Red(`nothing was compared of: ${nothing.join(', ')}`);
  const { copy, target } = inputs.entries;
  const { entries, leftOut } = withoutMissingRoles(copy, inputs.roles);
  const { differences, counted, allowed } = compareEntries({ copy: entries, target }, allow);
  const all = [
    ...compareRows(inputs.rows),
    ...inputs.links.flatMap(linkFault),
    ...differences,
    ...inputs.outside.flatMap(outsideFault),
  ];
  all.sort((a, b) => order(a) - order(b));
  const besides = [...counted, ...newInAuth(inputs.rows)];
  return { totals, differences: all, counted: besides, allowed, leftOut };
}

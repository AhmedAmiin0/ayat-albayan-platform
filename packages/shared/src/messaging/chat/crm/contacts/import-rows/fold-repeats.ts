import type { CrmImportDraft } from './import-rows.types';
import { planKeys } from './plan-keys';
import { uniqueBy } from './unique';

// docs/77 «Import»: rows repeated in one file (same phone, or same channel and handle) are one
// person. The first row keeps its values; a repeat fills only what it lacks.

const fill = (first: CrmImportDraft, repeat: CrmImportDraft): CrmImportDraft => ({
  ...first,
  phone: first.phone ?? repeat.phone,
  name: first.name ?? repeat.name,
  note: first.note ?? repeat.note,
  values: { ...repeat.values, ...first.values },
  tag_names: uniqueBy([...first.tag_names, ...repeat.tag_names], (t) => t.toLowerCase()),
  handles: uniqueBy([...first.handles, ...repeat.handles], (h) => `${h.channel}:${h.handle}`),
});

interface Folded {
  drafts: CrmImportDraft[];
  repeated: number[];
}

const firstOf = (byKey: ReadonlyMap<string, number>, draft: CrmImportDraft): number | undefined =>
  planKeys(draft)
    .map((key) => byKey.get(key))
    .find((index) => index !== undefined);

interface Folding extends Folded {
  byKey: Map<string, number>;
}

function place(folding: Folding, draft: CrmImportDraft): void {
  const at = firstOf(folding.byKey, draft);
  const first = at === undefined ? undefined : folding.drafts[at];
  const index = at ?? folding.drafts.length;
  const person = first === undefined ? draft : fill(first, draft);
  folding.drafts[index] = person;
  if (first !== undefined) folding.repeated.push(draft.row_no);
  for (const key of planKeys(person)) folding.byKey.set(key, index);
}

/** Keys are indexed as people grow, so a whole file folds in one pass. */
export function foldRepeats(drafts: readonly CrmImportDraft[]): Folded {
  const folding: Folding = { drafts: [], repeated: [], byKey: new Map() };
  for (const draft of drafts) place(folding, draft);
  return { drafts: folding.drafts, repeated: folding.repeated };
}

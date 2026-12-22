import type { CrmImportDraft } from './import-rows.types';
import { planKeys } from './plan-keys';
import { uniqueBy } from './unique';

// docs/77 «Import»: rows repeated in one file (same phone, or same channel and handle) are one
// person. The first row keeps its values; a repeat fills only what it lacks. Two different
// phones are two people, even with the same handle (docs/77-crm-contacts-review 2.9).

const fill = (first: CrmImportDraft, repeat: CrmImportDraft): CrmImportDraft => ({
  ...first,
  phone: first.phone ?? repeat.phone,
  name: first.name ?? repeat.name,
  note: first.note ?? repeat.note,
  values: { ...repeat.values, ...first.values },
  tag_names: uniqueBy([...first.tag_names, ...repeat.tag_names], (t) => t.toLowerCase()),
  handles: uniqueBy([...first.handles, ...repeat.handles], (h) => `${h.channel}:${h.handle}`),
});

const differ = (a: string | null, b: string | null): boolean => a !== null && b !== null && a !== b;

interface Folded {
  drafts: CrmImportDraft[];
  repeated: number[];
}

interface Folding {
  people: (CrmImportDraft | undefined)[];
  byKey: Map<string, number[]>;
  repeated: number[];
}

/** The earlier people a draft joins, lowest first, each phone agreeing with those before it. */
function joined(folding: Folding, draft: CrmImportDraft): number[] {
  const found = [...new Set(planKeys(draft).flatMap((key) => folding.byKey.get(key) ?? []))];
  const start = { phone: draft.phone, picked: new Array<number>() };
  return found
    .sort((a, b) => a - b)
    .reduce((acc, index) => {
      const phone = folding.people[index]?.phone ?? null;
      return differ(acc.phone, phone)
        ? acc
        : { phone: acc.phone ?? phone, picked: [...acc.picked, index] };
    }, start).picked;
}

function place(folding: Folding, draft: CrmImportDraft): void {
  const picked = joined(folding, draft);
  const index = picked[0] ?? folding.people.length;
  const [first = draft, ...rest] = [...picked.flatMap((i) => folding.people[i] ?? []), draft];
  const person = rest.reduce(fill, first);
  const gone = new Set(picked.slice(1));
  folding.repeated.push(...rest.map((d) => d.row_no));
  for (const i of gone) folding.people[i] = undefined;
  folding.people[index] = person;
  for (const key of planKeys(person)) {
    const others = (folding.byKey.get(key) ?? []).filter((i) => !gone.has(i) && i !== index);
    folding.byKey.set(key, [...others, index]);
  }
}

/** Keys are indexed as people grow, so a whole file folds in one pass. */
export function foldRepeats(drafts: readonly CrmImportDraft[]): Folded {
  const folding: Folding = { people: [], byKey: new Map(), repeated: [] };
  for (const draft of drafts) place(folding, draft);
  return {
    drafts: folding.people.flatMap((d) => (d === undefined ? [] : [d])),
    repeated: folding.repeated.sort((a, b) => a - b),
  };
}

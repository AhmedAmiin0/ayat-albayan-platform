import { describe, expect, it } from 'vitest';
import type { CrmImportRule } from '../../contracts';
import { draftFates, type CrmImportDraft, type CrmImportMatch } from '..';

const draft = (row_no: number, patch: Partial<CrmImportDraft>): CrmImportDraft => ({
  row_no,
  phone: null,
  name: null,
  handles: [],
  tag_names: [],
  values: {},
  note: null,
  ...patch,
});
const C1 = 'c1000000-0000-4000-8000-000000000001';
const match = (patch: Partial<CrmImportMatch>): CrmImportMatch => ({
  contact_id: C1,
  has_phone: true,
  refused: false,
  own_number: false,
  has_owner: false,
  ...patch,
});
const IG = { channel: 'instagram', handle: 'h' } as const;
const P1 = '+966500000101';
const P2 = '+966500000102';
const fates = (
  drafts: CrmImportDraft[],
  matches: [string, CrmImportMatch][],
  rule: CrmImportRule = 'fill',
) => draftFates(drafts, new Map(matches), rule).map(({ fate, contact_id }) => [fate, contact_id]);

describe("draftFates: the academy's own numbers are never contacts", () => {
  it.each(['fill', 'replace', 'skip'] as const)('refuses one under %s, admin or not', (rule) => {
    const own = match({ contact_id: null, has_phone: false, own_number: true });
    const [fate] = draftFates([draft(1, { phone: P1 })], new Map([[`phone:${P1}`, own]]), rule);
    expect(fate).toMatchObject({ fate: 'refused', takes_owner: false, takes_turn: false });
  });
});

describe('draftFates: a handle-only contact takes the first new number only', () => {
  it('a later row with another number and the same handle is a new person', () => {
    const rows = [draft(1, { phone: P1, handles: [IG] }), draft(2, { phone: P2, handles: [IG] })];
    const only = match({ has_phone: false });
    expect(fates(rows, [['instagram:h', only]])).toEqual([
      ['existing', C1],
      ['created', null],
    ]);
    expect(fates(rows, [['instagram:h', only]], 'replace')).toEqual([
      ['existing', C1],
      ['created', null],
    ]);
  });

  it('under skip the contact gets no number, so the later row still matches it', () => {
    const rows = [draft(1, { phone: P1, handles: [IG] }), draft(2, { phone: P2, handles: [IG] })];
    expect(fates(rows, [['instagram:h', match({ has_phone: false })]], 'skip')).toEqual([
      ['skipped', C1],
      ['skipped', C1],
    ]);
  });

  it('a later row with no number still matches the handle', () => {
    const rows = [draft(1, { phone: P1, handles: [IG] }), draft(2, { handles: [IG] })];
    expect(fates(rows, [['instagram:h', match({ has_phone: false })]])).toEqual([
      ['existing', C1],
      ['existing', C1],
    ]);
  });
});

describe('draftFates: turns (automatic distribution)', () => {
  const owned = match({ has_owner: true });

  it('under fill a row whose contact has an owner takes no turn but may keep its owner', () => {
    const [fate] = draftFates([draft(1, { phone: P1 })], new Map([[`phone:${P1}`, owned]]), 'fill');
    expect(fate).toMatchObject({ fate: 'existing', takes_owner: true, takes_turn: false });
  });

  it('under replace it still takes one', () => {
    const map = new Map([[`phone:${P1}`, owned]]);
    const [fate] = draftFates([draft(1, { phone: P1 })], map, 'replace');
    expect(fate).toMatchObject({ takes_owner: true, takes_turn: true });
  });

  it('a new person and an unowned contact take one', () => {
    const rows = [draft(1, { phone: P1 }), draft(2, { phone: P2 })];
    const out = draftFates(rows, new Map([[`phone:${P2}`, match({})]]), 'fill');
    expect(out.map((f) => f.takes_turn)).toEqual([true, true]);
  });
});

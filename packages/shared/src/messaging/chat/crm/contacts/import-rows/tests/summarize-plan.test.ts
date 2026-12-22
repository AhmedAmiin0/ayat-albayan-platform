import { describe, expect, it } from 'vitest';
import {
  planKeys,
  summarizePlan,
  type CrmImportDraft,
  type CrmImportMatch,
  type CrmImportPlan,
} from '..';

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
const KNOWN_PHONE = draft(1, { phone: '+966500000101' });
const KNOWN_HANDLE = draft(2, { handles: [{ channel: 'messenger', handle: 'known.page' }] });
const NEW_ONE = draft(3, {
  phone: '+966500000103',
  handles: [{ channel: 'instagram', handle: 'known.page' }],
});
const KNOWN_BY_ONE_KEY = draft(8, {
  phone: '+966500000199',
  handles: [{ channel: 'instagram', handle: 'new.handle' }],
});
const PLAN: CrmImportPlan = {
  rows: 8,
  drafts: [KNOWN_PHONE, KNOWN_HANDLE, NEW_ONE, KNOWN_BY_ONE_KEY],
  invalid: [
    { row_no: 4, reason: 'invalid_phone' },
    { row_no: 5, reason: 'no_phone_or_handle' },
  ],
  repeated: [6, 7],
};
const held = (contact: string): CrmImportMatch => ({
  contact_id: `c1000000-0000-4000-8000-00000000000${contact}`,
  has_phone: true,
  refused: false,
  own_number: false,
  has_owner: false,
});
const EXISTING = new Map([
  ['phone:+966500000101', held('1')],
  ['messenger:known.page', held('2')],
  ['instagram:known.page', held('3')],
  ['phone:+966500000199', held('4')],
]);

describe('planKeys', () => {
  it('keys a draft by its phone and each handle with its channel', () => {
    expect(planKeys(NEW_ONE)).toEqual(['phone:+966500000103', 'instagram:known.page']);
    expect(planKeys(KNOWN_HANDLE)).toEqual(['messenger:known.page']);
    expect(planKeys(draft(1, {}))).toEqual([]);
  });
});

describe('summarizePlan: the three duplicate rules', () => {
  it.each(['fill', 'replace'] as const)('%s counts the known people as existing', (rule) => {
    expect(summarizePlan(PLAN, EXISTING, rule)).toEqual({
      rows: 8,
      created: 1,
      existing: 3,
      skipped: 0,
      invalid: 2,
      repeated: 2,
      no_phone: 0,
    });
  });

  it('skip counts the known people as existing, not as skipped', () => {
    expect(summarizePlan(PLAN, EXISTING, 'skip')).toEqual({
      rows: 8,
      created: 1,
      existing: 3,
      skipped: 0,
      invalid: 2,
      repeated: 2,
      no_phone: 0,
    });
  });

  it('creates every draft when nobody is known', () => {
    expect(summarizePlan(PLAN, new Map(), 'skip')).toMatchObject({
      created: 4,
      existing: 0,
      skipped: 0,
    });
  });

  it('counts an empty plan as zero everywhere', () => {
    const empty = { rows: 0, drafts: [], invalid: [], repeated: [] };
    expect(summarizePlan(empty, EXISTING, 'fill')).toEqual({
      rows: 0,
      created: 0,
      existing: 0,
      skipped: 0,
      invalid: 0,
      repeated: 0,
      no_phone: 0,
    });
  });

  it("counts the academy's own number as invalid, not skipped", () => {
    const own = { ...held('6'), contact_id: null, has_phone: false, own_number: true };
    const only = { rows: 1, drafts: [KNOWN_PHONE], invalid: [], repeated: [] };
    const known = new Map([['phone:+966500000101', own]]);
    expect(summarizePlan(only, known, 'fill')).toMatchObject({ invalid: 1, skipped: 0 });
  });

  it('counts a teacher-only row as skipped and a row ending with no chat as no_phone', () => {
    const teacher = { ...held('5'), refused: true };
    const known = new Map([...EXISTING, ['phone:+966500000101', teacher]]);
    expect(summarizePlan(PLAN, known, 'fill')).toMatchObject({ existing: 2, skipped: 1 });
    expect(summarizePlan(PLAN, new Map(), 'fill')).toMatchObject({ created: 4, no_phone: 1 });
  });
});

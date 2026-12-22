import { describe, expect, it } from 'vitest';
import { planKeys, summarizePlan, type CrmImportDraft, type CrmImportPlan } from '..';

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
const EXISTING = new Set(['phone:+966500000101', 'messenger:known.page', 'phone:+966500000199']);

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
    });
  });

  it('skip counts the known people as skipped', () => {
    expect(summarizePlan(PLAN, EXISTING, 'skip')).toEqual({
      rows: 8,
      created: 1,
      existing: 0,
      skipped: 3,
      invalid: 2,
      repeated: 2,
    });
  });

  it('creates every draft when nobody is known', () => {
    expect(summarizePlan(PLAN, new Set(), 'skip')).toMatchObject({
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
    });
  });
});

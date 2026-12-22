import { describe, expect, it } from 'vitest';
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
const C2 = 'c1000000-0000-4000-8000-000000000002';
const match = (patch: Partial<CrmImportMatch>): CrmImportMatch => ({
  contact_id: C1,
  has_phone: true,
  refused: false,
  own_number: false,
  has_owner: false,
  ...patch,
});
const IG = { channel: 'instagram', handle: 'h' } as const;
const FB = { channel: 'messenger', handle: 'h' } as const;
const fateOf = (d: CrmImportDraft, matches: [string, CrmImportMatch][], rule = 'fill' as const) =>
  draftFates([d], new Map(matches), rule)[0];

describe('draftFates: a known number decides (docs/77-crm-contacts-plan)', () => {
  it('matches a known number and ignores its handles', () => {
    const d = draft(1, { phone: '+966500000101', handles: [IG] });
    const fate = fateOf(d, [
      ['phone:+966500000101', match({ contact_id: C2 })],
      ['instagram:h', match({ has_phone: false })],
    ]);
    expect(fate).toEqual({
      row_no: 1,
      fate: 'existing',
      contact_id: C2,
      takes_owner: true,
      takes_turn: true,
    });
  });

  it('matches a handle when the row has no number', () => {
    const fate = fateOf(draft(1, { handles: [IG] }), [['instagram:h', match({})]]);
    expect(fate).toEqual({
      row_no: 1,
      fate: 'existing',
      contact_id: C1,
      takes_owner: true,
      takes_turn: true,
    });
  });

  it('matches a handle when its holder has no WhatsApp number, and gives it the number', () => {
    const d = draft(1, { phone: '+966500000101', handles: [IG] });
    const fate = fateOf(d, [['instagram:h', match({ has_phone: false })]]);
    expect(fate).toEqual({
      row_no: 1,
      fate: 'existing',
      contact_id: C1,
      takes_owner: true,
      takes_turn: true,
    });
  });

  it('makes a new person when a new number meets a handle whose holder has a number', () => {
    const d = draft(1, { phone: '+966500000101', handles: [IG, FB] });
    const fate = fateOf(d, [
      ['instagram:h', match({})],
      ['messenger:h', match({ contact_id: C2, has_phone: false })],
    ]);
    expect(fate).toEqual({
      row_no: 1,
      fate: 'existing',
      contact_id: C2,
      takes_owner: true,
      takes_turn: true,
    });
    expect(
      fateOf(draft(2, { phone: '+966500000102', handles: [IG] }), [['instagram:h', match({})]]),
    ).toEqual({
      row_no: 2,
      fate: 'created',
      contact_id: null,
      takes_owner: true,
      takes_turn: true,
    });
  });
});

describe('draftFates: teacher-only people and rows with no chat', () => {
  it('skips a row matching a teacher-only number or contact for a non-admin', () => {
    const teacher = match({ contact_id: null, refused: true });
    expect(
      fateOf(draft(1, { phone: '+966500000101' }), [['phone:+966500000101', teacher]]),
    ).toEqual({
      row_no: 1,
      fate: 'refused',
      contact_id: null,
      takes_owner: false,
      takes_turn: false,
    });
    expect(
      fateOf(draft(2, { handles: [IG] }), [['instagram:h', match({ refused: true })]]),
    ).toMatchObject({ fate: 'refused', takes_owner: false, takes_turn: false });
  });

  it('creates a teacher number unknown as a contact for the admin', () => {
    const teacher = match({ contact_id: null });
    expect(
      fateOf(draft(1, { phone: '+966500000101' }), [['phone:+966500000101', teacher]]),
    ).toMatchObject({ fate: 'created', takes_owner: true, takes_turn: true });
  });

  it('gives no owner to a row that ends with no chat', () => {
    expect(fateOf(draft(1, { handles: [IG] }), [])).toMatchObject({
      fate: 'created',
      takes_owner: false,
    });
    expect(
      fateOf(draft(2, { handles: [IG] }), [['instagram:h', match({ has_phone: false })]]),
    ).toMatchObject({ fate: 'existing', takes_owner: false, takes_turn: false });
  });

  it('gives no owner to a known row the skip rule leaves', () => {
    const d = draft(1, { phone: '+966500000101' });
    const fates = draftFates([d], new Map([['phone:+966500000101', match({})]]), 'skip');
    expect(fates).toEqual([
      { row_no: 1, fate: 'skipped', contact_id: C1, takes_owner: false, takes_turn: false },
    ]);
  });
});

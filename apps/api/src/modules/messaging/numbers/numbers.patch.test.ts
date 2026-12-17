import { describe, expect, it } from 'vitest';
import { numberRow } from './numbers.fakes';
import { numberPatch } from './numbers.patch';

describe('numberPatch: a PATCH never leaves a row saying something false', () => {
  const checked = numberRow({ display_phone_e164: '+15550001111', health: { ok: true }, checked_at: '2026-10-22T08:00:00Z' });

  it('a new phone id drops the old id\'s phone, health and check time', () => {
    expect(numberPatch(checked, { phone_number_id: '1000000009' })).toEqual({
      phone_number_id: '1000000009', display_phone_e164: null, health: null, checked_at: null,
      evolution_sync: null,
    });
  });

  it('the same phone id, or none, keeps them', () => {
    expect(numberPatch(checked, { phone_number_id: checked.phone_number_id })).toEqual({
      phone_number_id: checked.phone_number_id,
    });
    expect(numberPatch(checked, { label: 'رقم' })).toEqual({ label: 'رقم' });
  });

  it('a new provider drops the old driver\'s health and check time', () => {
    expect(numberPatch(checked, { provider: 'kapso' })).toEqual({
      provider: 'kapso', health: null, checked_at: null,
    });
  });

  it('the same provider keeps them', () => {
    expect(numberPatch(checked, { provider: 'meta' })).toEqual({ provider: 'meta' });
  });

  it('a fallback rank is a plain write (docs/23c decision 9)', () => {
    expect(numberPatch(checked, { fallback_rank: 5 })).toEqual({ fallback_rank: 5 });
  });

  it('moving a default to the other role unsets is_default (the default never moves silently)', () => {
    const def = numberRow({ purpose: 'notifications', is_default: true, enabled: true });
    expect(numberPatch(def, { purpose: 'chat' })).toEqual({ purpose: 'chat', is_default: false });
    expect(numberPatch(def, { purpose: 'notifications' })).toEqual({ purpose: 'notifications' });
  });

  it('disabling a default unsets is_default; disabling a spare changes nothing else', () => {
    expect(numberPatch(numberRow({ is_default: true, enabled: true }), { enabled: false })).toEqual(
      { enabled: false, is_default: false },
    );
    expect(
      numberPatch(numberRow({ is_default: false, enabled: true }), { enabled: false }),
    ).toEqual({ enabled: false });
  });
});

describe('numberPatch: linking or unlinking a Meta app (docs/71 part 1)', () => {
  const checked = numberRow({ health: { ok: true }, checked_at: '2026-10-22T08:00:00Z' });
  const APP = '7a2d3b51-1c8f-4d30-8e2b-4f6c8daf2031';

  it('linking an app drops health and check time (the credentials changed)', () => {
    expect(numberPatch(checked, { meta_app_id: APP })).toEqual({
      meta_app_id: APP,
      health: null,
      checked_at: null,
    });
  });

  it('unlinking drops them too; the same app keeps them', () => {
    const linked = numberRow({ ...checked, meta_app_id: APP });
    expect(numberPatch(linked, { meta_app_id: null })).toEqual({
      meta_app_id: null,
      health: null,
      checked_at: null,
    });
    expect(numberPatch(linked, { meta_app_id: APP })).toEqual({ meta_app_id: APP });
  });
});

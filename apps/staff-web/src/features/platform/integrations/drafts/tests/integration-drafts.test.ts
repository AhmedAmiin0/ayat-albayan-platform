import { describe, expect, it } from 'vitest';
import { integrationItems } from '@/features/platform/integrations/integrations.fixture';
import { heldDraftOf, placeIntegrationDraft, placePlainDrafts } from '@/features/platform/integrations/drafts/integration-drafts';

const items = integrationItems().filter((i) => i.group === 'kapso' || i.key === 'WA_WABA_ID');

describe('placeIntegrationDraft (the held integration edits)', () => {
  it('sets a key and keeps the others', () => {
    const one = placeIntegrationDraft({}, 'WA_WABA_ID', 'next-waba');
    expect(placeIntegrationDraft(one, 'WA_ACCESS_TOKEN', 'typed')).toEqual({
      WA_WABA_ID: 'next-waba',
      WA_ACCESS_TOKEN: 'typed',
    });
  });

  it('null drops the key; dropping a missing key returns the same map', () => {
    const one = placeIntegrationDraft({}, 'WA_WABA_ID', 'next-waba');
    expect(placeIntegrationDraft(one, 'WA_WABA_ID', null)).toEqual({});
    expect(placeIntegrationDraft(one, 'WA_ACCESS_TOKEN', null)).toBe(one);
  });
});

describe('placePlainDrafts (a form edit becomes held diffs)', () => {
  it('keeps only the fields that differ from the value in use', () => {
    const next = { WA_WABA_ID: 'other-waba' };
    expect(placePlainDrafts({}, { items, next })).toEqual({ WA_WABA_ID: 'other-waba' });
  });

  it('typing a value back to the one in use drops its draft', () => {
    const held = { WA_WABA_ID: 'other-waba' };
    expect(placePlainDrafts(held, { items, next: { WA_WABA_ID: 'db-waba' } })).toEqual({});
  });

  it('leaves the drafts of keys outside these items alone', () => {
    const held = { WA_ACCESS_TOKEN: 'typed secret' };
    expect(placePlainDrafts(held, { items, next: {} })).toEqual(held);
  });
});

describe('heldDraftOf (the form shows the held edits over the saved values)', () => {
  it('overlays a held plain value and ignores held secrets', () => {
    const draft = heldDraftOf(items, { WA_WABA_ID: 'other-waba', WA_ACCESS_TOKEN: 'x' });
    expect(draft.WA_WABA_ID).toBe('other-waba');
    expect(Object.keys(draft)).not.toContain('WA_ACCESS_TOKEN');
  });

  it('with nothing held it is the saved value, empty when unset', () => {
    const draft = heldDraftOf(items, {});
    expect(draft.WA_WABA_ID).toBe('db-waba');
    expect(Object.values(draft).every((v) => typeof v === 'string')).toBe(true);
  });
});

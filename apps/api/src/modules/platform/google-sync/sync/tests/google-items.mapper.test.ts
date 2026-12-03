import { describe, expect, it } from 'vitest';
import { patchOf } from '@/modules/platform/google-sync/sync/google-items.mapper';

const at = new Date('2026-12-01T10:00:00Z');

describe('patchOf: one outbox update per outcome, always releasing the claim', () => {
  it('synced keeps the google ids and resets attempts', () => {
    const patch = patchOf({ state: 'synced', googleId: 'g', parentId: 'p', hash: 'h' }, at);
    expect(patch).toMatchObject({ state: 'synced', google_id: 'g', google_parent_id: 'p' });
    expect(patch).toMatchObject({ content_hash: 'h', attempts: 0, claim_token: null });
    expect(patch.synced_at).toBe(at.toISOString());
  });

  it('gone and failed keep the error', () => {
    expect(patchOf({ state: 'gone', error: 'x' }, at)).toMatchObject({ state: 'gone', last_error: 'x' });
    const failed = patchOf({ state: 'failed', error: 'y', attempts: 3 }, at);
    expect(failed).toMatchObject({ state: 'failed', last_error: 'y', attempts: 3 });
  });

  it('retry goes back to pending at the given time', () => {
    const later = new Date('2026-12-01T11:00:00Z');
    const patch = patchOf({ state: 'retry', error: 'z', attempts: 2, at: later }, at);
    expect(patch).toMatchObject({ state: 'pending', next_attempt_at: later.toISOString() });
  });

  it('skipped writes the ids only when the writer gave them', () => {
    const bare = patchOf({ state: 'skipped', reason: 'teacher_unmapped' }, at);
    expect(bare).toMatchObject({ state: 'skipped', skip_reason: 'teacher_unmapped', planned: null });
    expect(bare).not.toHaveProperty('google_id');
    expect(bare).not.toHaveProperty('google_parent_id');
    const ids = patchOf({ state: 'skipped', reason: 'already_in_sheet', googleId: null, parentId: 'f' }, at);
    expect(ids).toMatchObject({ google_id: null, google_parent_id: 'f' });
  });
});

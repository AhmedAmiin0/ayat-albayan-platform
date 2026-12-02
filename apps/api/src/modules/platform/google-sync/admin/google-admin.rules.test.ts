import type { GoogleSyncSettings } from '@ab/catalog';
import { describe, expect, it } from 'vitest';
import { confirmedRoot, wentLive, windowOpened } from './google-admin.rules';

const settings = (s: Partial<GoogleSyncSettings>): GoogleSyncSettings => ({
  enabled: true,
  mode: 'live',
  window_days: 30,
  ...s,
});
const ROOT = { id: 'root-1', name: 'root' };
const SHEET = { id: 'sheet-1', name: 'sheet' };
const FOUND = { root_folder: ROOT, summary_sheet: SHEET };

describe('wentLive', () => {
  it('is true from dry run, or from off, to live and on', () => {
    expect(wentLive(settings({ mode: 'dry_run' }), settings({}))).toBe(true);
    expect(wentLive(settings({ enabled: false }), settings({}))).toBe(true);
  });

  it('is false when it stays live, or ends off or in dry run', () => {
    expect(wentLive(settings({}), settings({}))).toBe(false);
    expect(wentLive(settings({ mode: 'dry_run' }), settings({ enabled: false }))).toBe(false);
    expect(wentLive(settings({ enabled: false }), settings({ mode: 'dry_run' }))).toBe(false);
  });
});

describe('windowOpened', () => {
  it('is true when turned on, or when the window changes while on', () => {
    expect(windowOpened(settings({ enabled: false }), settings({}))).toBe(true);
    expect(windowOpened(settings({}), settings({ window_days: 60 }))).toBe(true);
  });

  it('is false when nothing changed or when it ends off', () => {
    expect(windowOpened(settings({}), settings({}))).toBe(false);
    expect(windowOpened(settings({}), settings({ enabled: false, window_days: 60 }))).toBe(false);
  });
});

describe('confirmedRoot', () => {
  it('returns the discovered root with the discovered sheet, or with no sheet', () => {
    const values = { root_folder_id: ROOT.id, summary_sheet_id: SHEET.id };
    expect(confirmedRoot(FOUND, values)).toEqual(ROOT);
    expect(confirmedRoot(FOUND, { ...values, summary_sheet_id: null })).toEqual(ROOT);
  });

  it('is null for a root or sheet discovery did not find, or no discovery', () => {
    const values = { root_folder_id: ROOT.id, summary_sheet_id: SHEET.id };
    expect(confirmedRoot(FOUND, { ...values, root_folder_id: 'other' })).toBeNull();
    expect(confirmedRoot(FOUND, { ...values, summary_sheet_id: 'other' })).toBeNull();
    expect(confirmedRoot({ root_folder: null, summary_sheet: null }, values)).toBeNull();
    expect(confirmedRoot(null, values)).toBeNull();
  });
});

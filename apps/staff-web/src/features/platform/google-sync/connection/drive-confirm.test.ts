import { describe, expect, it } from 'vitest';
import { googleStatus } from '@/features/platform/google-sync/google.fixture';
import { driveToConfirm } from './drive-confirm';

const ROOT = 'fake-root-folder-0001';
const confirmedOn = (rootId: string) => ({
  root_folder_id: rootId,
  root_folder_name: 'Root',
  summary_sheet_id: null,
  confirmed_at: '2026-01-01T00:00:00Z',
});

describe('driveToConfirm', () => {
  it('sends the found root and sheet while nothing is confirmed', () => {
    expect(driveToConfirm(googleStatus())).toEqual({
      root_folder_id: ROOT,
      summary_sheet_id: 'fake-summary-sheet-01',
    });
  });

  it('is null once the found root is the confirmed one', () => {
    expect(driveToConfirm(googleStatus({ drive: confirmedOn(ROOT) }))).toBeNull();
  });

  it('asks again when another root is confirmed, and sends no sheet when none was found', () => {
    const found = {
      at: '2026-01-01T00:00:00Z',
      calendars: [],
      root_folder: { id: ROOT, name: 'R' },
      summary_sheet: null,
    };
    const status = googleStatus({ drive: confirmedOn('other-root'), discovery: found });
    expect(driveToConfirm(status)).toEqual({ root_folder_id: ROOT, summary_sheet_id: null });
  });

  it('is null when discovery found no root', () => {
    expect(driveToConfirm(googleStatus({ discovery: null }))).toBeNull();
  });
});

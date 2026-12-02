import { describe, expect, it } from 'vitest';
import { mappedNeed } from '@/modules/platform/google-sync/writers/drive/drive-need';

describe('mappedNeed (docs/24 §3)', () => {
  it('a mapped folder and sheet are ready', () => {
    expect(mappedNeed({ folder_id: 'F', attendance_sheet_id: 'S' })).toEqual({
      kind: 'ready',
      drive: { folderId: 'F', sheetId: 'S' },
    });
  });

  it('a folder without a sheet still needs the sheet, never a new folder', () => {
    expect(mappedNeed({ folder_id: 'F', attendance_sheet_id: null })).toEqual({
      kind: 'create',
      folder: false,
      sheet: true,
      rootId: null,
    });
  });

  it('no folder leaves the decision to the Drive root', () => {
    expect(mappedNeed({ folder_id: null, attendance_sheet_id: 'S' })).toBeNull();
    expect(mappedNeed({ folder_id: '', attendance_sheet_id: null })).toBeNull();
  });
});

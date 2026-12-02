import type { DriveNeed, MappedFiles } from './drive.types';

/** What a mapped student still needs; `null` with no folder mapped (the Drive root decides). */
export function mappedNeed(files: MappedFiles): DriveNeed | null {
  const { folder_id: folderId, attendance_sheet_id: sheetId } = files;
  if (folderId && sheetId) return { kind: 'ready', drive: { folderId, sheetId } };
  return folderId ? { kind: 'create', folder: false, sheet: true, rootId: null } : null;
}

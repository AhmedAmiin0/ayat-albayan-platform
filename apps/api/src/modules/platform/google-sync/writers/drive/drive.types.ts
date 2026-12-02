/** A confirmed student's folder and attendance sheet; `null` = not confirmed / no Drive root. */
export interface StudentDrive {
  folderId: string;
  sheetId: string;
}

export type DriveNeed =
  | { kind: 'ready'; drive: StudentDrive }
  | { kind: 'create'; folder: boolean; sheet: boolean; rootId: string | null }
  | { kind: 'unmapped' }
  | { kind: 'no_root' };

export interface MappedFiles {
  folder_id: string | null;
  attendance_sheet_id: string | null;
}

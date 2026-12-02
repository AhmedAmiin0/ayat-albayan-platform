import { Injectable } from '@nestjs/common';
import { GoogleAccountQueries } from '@/modules/platform/google-sync/oauth/google-account.queries';
import type { GoogleClient } from '@/modules/platform/google-sync/google-client.port';
import { ATTENDANCE_HEADER, MIME } from '@/modules/platform/google-sync/google-format';
import { GoogleMapQueries } from '@/modules/platform/google-sync/map/google-map.queries';
import { attendanceSheetName, studentFolderName } from './pdf-name';
import { brandStyle } from '@/modules/platform/google-sync/writers/sheets/sheet-style';
import { mappedNeed } from './drive-need';
import type { DriveNeed, StudentDrive } from './drive.types';

interface EnsureInput {
  google: GoogleClient;
  studentId: string;
  studentName: string;
}
type Placed = EnsureInput & { folderId: string };

/** docs/24 §3: each new id is recorded at once, so a retry never makes a twin. */
@Injectable()
export class DriveFiles {
  constructor(
    private readonly map: GoogleMapQueries,
    private readonly account: GoogleAccountQueries,
  ) {}

  async need(studentId: string): Promise<DriveNeed> {
    const files = await this.map.files(studentId);
    if (!files) return { kind: 'unmapped' };
    return mappedNeed(files) ?? (await this.rootNeed());
  }

  /** Live only: makes what is missing and returns the place. */
  async ensure(input: EnsureInput): Promise<StudentDrive | null> {
    const need = await this.need(input.studentId);
    if (need.kind === 'ready') return need.drive;
    if (need.kind !== 'create') return null;
    const folderId = await this.folder(input, need.rootId);
    if (!folderId) return null;
    const placed = { ...input, folderId };
    const reused = need.folder ? undefined : await this.reuseSheet(placed);
    return reused === undefined ? this.newSheet(placed) : reused;
  }

  private async rootNeed(): Promise<DriveNeed> {
    const acct = await this.account.get();
    if (!acct.root_folder_id || !acct.drive_confirmed_at) return { kind: 'no_root' };
    return { kind: 'create', folder: true, sheet: true, rootId: acct.root_folder_id };
  }

  private async folder(input: EnsureInput, rootId: string | null): Promise<string | null> {
    const files = await this.map.files(input.studentId);
    const known = files?.folder_id ?? null;
    if (known || !rootId) return known;
    const name = studentFolderName(input.studentName);
    const { id } = await input.google.createFolder({ name, parentId: rootId });
    await this.map.recordCreated({ studentId: input.studentId, patch: { folder_id: id } });
    return id;
  }

  /**
   * A script folder without a confirmed sheet reuses its attendance sheet, never a twin: `null`
   * when the folder holds several, `undefined` when it holds none.
   */
  private async reuseSheet(p: Placed): Promise<StudentDrive | null | undefined> {
    const found = await p.google.findFiles({
      name: attendanceSheetName(p.studentName),
      parentId: p.folderId,
      mimeType: MIME.sheet,
    });
    if (found.length > 1) return null;
    const [sheet] = found;
    if (!sheet) return undefined;
    await this.map.recordSheet({ studentId: p.studentId, sheetId: sheet.id });
    return { folderId: p.folderId, sheetId: sheet.id };
  }

  private async newSheet(p: Placed): Promise<StudentDrive> {
    const name = attendanceSheetName(p.studentName);
    const { id: sheetId } = await p.google.createSpreadsheet({ name, parentId: p.folderId });
    await this.map.recordCreated({
      studentId: p.studentId,
      patch: { attendance_sheet_id: sheetId },
    });
    await p.google.updateValues({
      spreadsheetId: sheetId,
      range: 'A1:M1',
      values: [[...ATTENDANCE_HEADER]],
    });
    await p.google.batchUpdate({
      spreadsheetId: sheetId,
      requests: brandStyle(ATTENDANCE_HEADER.length),
    });
    return { folderId: p.folderId, sheetId };
  }
}

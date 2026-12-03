import type {
  CellValue,
  GoogleClient,
  Rows,
} from '@/modules/platform/google-sync/google-client.port';
import type { GoogleData } from '@/modules/platform/google-sync/google-data';
import type { ItemResult, SyncItem } from '@/modules/platform/google-sync/sync/google-items.types';
import type {
  GoogleSyncSource,
  ReportSource,
} from '@/modules/platform/google-sync/sync/google-sync.source.repo';
import type { DriveFiles } from '@/modules/platform/google-sync/writers/drive/drive-files';
import type { StudentDrive } from '@/modules/platform/google-sync/writers/drive/drive.types';
import type { attendanceStats } from './attendance-row';
import type { SummaryStudent } from './summary-row';

export interface SheetDeps {
  source: GoogleSyncSource;
  drive: DriveFiles;
  data: GoogleData;
}

/** Whether the report's PDF is in Drive (its file id) or what the row does meanwhile. */
export type PdfGate = { kind: 'ready'; fileId: string } | { kind: 'wait'; result: ItemResult };

export interface AttendanceWrite {
  item: SyncItem;
  src: ReportSource;
  date: string;
  pdfFileId: string;
  google: GoogleClient;
}

/** Our attendance row found again in the student's sheet. */
export interface OwnRow {
  spreadsheetId: string;
  row: number;
  values: CellValue[];
  hash: string;
}

export interface SummaryTarget {
  item: SyncItem;
  src: ReportSource;
  summaryId: string;
}

export interface SummaryUpsert extends SummaryTarget {
  google: GoogleClient;
  drive: StudentDrive;
}

export interface SummaryWrite extends SummaryUpsert {
  rows: Rows;
  student: SummaryStudent;
  stats: ReturnType<typeof attendanceStats>;
  hash: string;
}

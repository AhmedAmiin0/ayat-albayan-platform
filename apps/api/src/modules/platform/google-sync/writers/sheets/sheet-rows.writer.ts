import { Injectable } from '@nestjs/common';
import { DriveFiles } from '@/modules/platform/google-sync/writers/drive/drive-files';
import { GoogleData } from '@/modules/platform/google-sync/google-data';
import type { ItemResult, SyncItem } from '@/modules/platform/google-sync/sync/google-items.types';
import { GoogleSyncSource } from '@/modules/platform/google-sync/sync/google-sync.source.repo';
import type { ItemWriter, WriteCtx } from '@/modules/platform/google-sync/sync/write-context';
import { writeAttendance } from './attendance-row.writer';
import { writeSummary } from './summary-row.writer';

/** attendance_row and summary_row (docs/24 §2.5, §2.6). */
@Injectable()
export class SheetRowsWriter implements ItemWriter {
  constructor(
    private readonly source: GoogleSyncSource,
    private readonly drive: DriveFiles,
    private readonly data: GoogleData,
  ) {}

  write(item: SyncItem, ctx: WriteCtx): Promise<ItemResult> {
    const deps = { source: this.source, drive: this.drive, data: this.data };
    return item.kind === 'summary_row'
      ? writeSummary(deps, item, ctx)
      : writeAttendance(deps, item, ctx);
  }
}

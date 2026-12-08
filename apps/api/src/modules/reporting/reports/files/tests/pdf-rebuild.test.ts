import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { ADMIN, ATTACHMENT_ID, REPORT_ID } from '@/modules/reporting/reports/tests/reports.fakes';
import { reportsApp } from '@/modules/reporting/reports/tests/test-app';
import { ReportFilesService } from '@/modules/reporting/reports/files/report-files.service';

const PATH = `${REPORT_ID}/0b7e4c1e-3f5a-4d2b-9c41-5a8e2f6d7c10.png`;
const PNG = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0);
const IMAGE = { mime: 'image/png' as const, size: 900, path: PATH };
const SAVED = {
  id: ATTACHMENT_ID,
  storage_path: PATH,
  mime: 'image/png',
  size: 900,
  created_at: '',
};

// The PDF links the report's files, so a change to them rebuilds it at the PDF job's next poll;
// the family is not messaged again (each ready message is deduped per report).
describe('ReportFilesService: a file change rebuilds the report PDF', () => {
  let h: Awaited<ReturnType<typeof reportsApp>>;
  let files: ReportFilesService;
  beforeAll(async () => {
    h = await reportsApp();
    files = h.app.get(ReportFilesService);
  });
  afterAll(() => h.app.close());
  beforeEach(() => h.reset());

  it('after a file is registered', async () => {
    h.storage.head.mockResolvedValue(PNG);
    h.files.add.mockResolvedValue(SAVED);
    await files.register({ id: REPORT_ID, user: ADMIN, file: IMAGE });
    expect(h.reports.rerenderPdf).toHaveBeenCalledWith(REPORT_ID);
  });

  it('after a file is removed', async () => {
    h.files.get.mockResolvedValue(SAVED);
    await files.remove({ id: REPORT_ID, attachmentId: ATTACHMENT_ID, user: ADMIN });
    expect(h.files.remove).toHaveBeenCalledWith(ATTACHMENT_ID);
    expect(h.reports.rerenderPdf).toHaveBeenCalledWith(REPORT_ID);
  });

  it('not when the file is refused', async () => {
    h.storage.head.mockResolvedValue(null);
    await expect(files.register({ id: REPORT_ID, user: ADMIN, file: IMAGE })).rejects.toThrow();
    expect(h.reports.rerenderPdf).not.toHaveBeenCalled();
  });
});

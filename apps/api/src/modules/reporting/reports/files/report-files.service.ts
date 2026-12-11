import type {
  AttachmentRegister,
  AttachmentUpload,
  ReportAttachmentView,
  SignedDownload,
  SignedUpload,
} from '@ab/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import { attachmentPath, BUCKETS, isPathOf } from '@/common/storage/storage.paths';
import { StorageService } from '@/common/storage/storage.service';
import { SNIFF_BYTES, sniffMime } from '@/common/storage/file-sniff';
import { reportFileName } from '@/modules/reporting/report-pdf';
import { badRequest, conflict } from '@/common/http/errors';
import { ReportAttachmentsRepo } from './report-attachments.repo';
import type { ReportRow } from '@/modules/reporting/reports/report-row';
import { ReportGate } from '@/modules/reporting/reports/shared/report-gate';
import { ReportsRepo } from '@/modules/reporting/reports/shared/reports.repo';
import { callerActor, type ReportCaller } from '@/modules/reporting/reports/shared/report-access';

/** A signed-in user, or the lesson's teacher through their report link. */
type FileRef = { id: string; user: ReportCaller };
type AttachmentRef = FileRef & { attachmentId: string };

/** Report files through signed URLs: the PDF (R6) and attachments (R7–R10; R-REP-02/03). */
@Injectable()
export class ReportFilesService {
  constructor(
    private readonly gate: ReportGate,
    private readonly files: ReportAttachmentsRepo,
    private readonly storage: StorageService,
    private readonly reports: ReportsRepo,
  ) {}

  /** R6: 1 h signed URL saved under the name the guardian gets; 409 pdf_not_ready before. */
  async pdfUrl({ id, user }: FileRef): Promise<SignedDownload> {
    return this.signPdf(await this.gate.load(id, user));
  }

  /** docs/16 row 36: the caller checked the student is hers; another student's report is 404. */
  async studentPdfUrl({
    id,
    studentId,
  }: {
    id: string;
    studentId: string;
  }): Promise<SignedDownload> {
    const row = await this.gate.row(id);
    if (row?.student_id !== studentId || row.status !== 'submitted') throw new NotFoundException();
    return this.signPdf(row);
  }

  private async signPdf(row: ReportRow): Promise<SignedDownload> {
    if (row.pdf_status !== 'ready' || !row.pdf_path) throw conflict('pdf_not_ready');
    const name = await this.files.pdfName({ studentId: row.student_id, lessonId: row.lesson_id });
    const download = name ? reportFileName(name) : undefined;
    return this.storage.signedDownload({
      bucket: BUCKETS.reports,
      path: row.pdf_path,
      ...(download ? { download } : {}),
    });
  }

  /**
   * R7: a signed upload URL for a new object under the report (the bucket enforces type and size).
   */
  async uploadUrl({ id, user, file }: FileRef & { file: AttachmentUpload }): Promise<SignedUpload> {
    await this.gate.editable(id, user);
    return this.storage.signedUpload({
      bucket: BUCKETS.attachments,
      path: attachmentPath({ reportId: id, mime: file.mime }),
      file,
    });
  }

  /**
   * R8: registers an uploaded object; the path must be under this report and exist (400
   * attachment_path), and its first bytes must be the mime it was sent as (400 attachment_type).
   * A submitted report's PDF is built again to link it (the PDF job's next poll).
   */
  async register({
    id,
    user,
    file,
  }: FileRef & { file: AttachmentRegister }): Promise<ReportAttachmentView> {
    await this.gate.editable(id, user);
    if (!isPathOf(file.path, id)) throw badRequest('attachment_path');
    const head = await this.storage.head(
      { bucket: BUCKETS.attachments, path: file.path },
      SNIFF_BYTES,
    );
    if (!head) throw badRequest('attachment_path');
    if (sniffMime(head) !== file.mime) throw badRequest('attachment_type');
    const saved = await this.files.add({
      report_id: id,
      storage_path: file.path,
      mime: file.mime,
      size: file.size,
      created_by: callerActor(user),
    });
    await this.reports.rerenderPdf(id);
    return saved;
  }

  /** R9: the row and its object; the PDF that linked it is built again. */
  async remove({ id, attachmentId, user }: AttachmentRef): Promise<void> {
    await this.gate.editable(id, user);
    const file = await this.files.get(id, attachmentId);
    if (!file) throw new NotFoundException();
    await this.storage.remove({ bucket: BUCKETS.attachments, path: file.storage_path });
    await this.files.remove(file.id);
    await this.reports.rerenderPdf(id);
  }

  /** R10: 1 h signed URL to one attachment. */
  async attachmentUrl({ id, attachmentId, user }: AttachmentRef): Promise<SignedDownload> {
    await this.gate.load(id, user);
    const file = await this.files.get(id, attachmentId);
    if (!file) throw new NotFoundException();
    return this.storage.signedDownload({ bucket: BUCKETS.attachments, path: file.storage_path });
  }
}

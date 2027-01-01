import { SETTING_DEFAULTS } from '@ab/settings';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { StorageService } from '@/common/storage/storage.service';
import { BUCKETS, reportPdfPath } from '@/common/storage/storage.paths';
import { pdfContact } from './render/pdf-contact';
import { pdfFiles } from './render/pdf-files';
import { pdfAssets } from './pdf-assets';
import type { ReportPdfModel } from './render/pdf-model';
import { footerLabel } from './render/pdf-pages';
import { PdfRenderer } from './render/pdf-renderer';
import { toModel } from './report-pdf.mapper';
import { ReportPdfSource, type ReportSource } from './report-pdf.source';
import { readyMessages } from './ready/report-ready-choice';
import { ReportReadyRepo } from './ready/report-ready.repo';
import { ReportPdfSettings, type ReportPdfSettingsValues } from './report-pdf.settings';
import { ReportFeedbackLink } from './feedback-link';
import type { Printed, Published } from './report-pdf.types';
import { reportHtml } from './template/template';
import { toFamilyModel } from './v2/family-model';
import { familyHtml } from './v2/family-template';

const DEFAULT_MINUTES = SETTING_DEFAULTS.report_teacher_edit_minutes;

/** A v2 report gets the v2 family page; every v1 report keeps the v1 page forever. */
function htmlOf(source: ReportSource, now: Date, model: ReportPdfModel): string {
  if (source.report.form_version !== 2) return reportHtml(model, pdfAssets());
  const { contact, files } = model;
  return familyHtml({ ...toFamilyModel(source, now), contact, files }, pdfAssets());
}

/** One report: read it, render the PDF, store it at reports/{student_id}/{lesson_id}.pdf. */
@Injectable()
export class ReportPdfPublisher {
  constructor(
    private readonly source: ReportPdfSource,
    private readonly renderer: PdfRenderer,
    private readonly storage: StorageService,
  ) {}

  private readonly log = new Logger(ReportPdfPublisher.name);

  /**
   * Property injection keeps the constructor at three parameters; required (a missing provider
   * fails at boot).
   */
  @Inject(ReportPdfSettings) private readonly settings!: ReportPdfSettings;
  @Inject(ReportFeedbackLink) private readonly feedback!: ReportFeedbackLink;
  @Inject(ReportReadyRepo) private readonly templates!: ReportReadyRepo;

  async publish(reportId: string, now: Date): Promise<Published> {
    return this.store(await this.print(reportId, now));
  }

  /** Reads and renders it; nothing is stored or told yet. A cut `signal` opens no new browser. */
  async print(reportId: string, now: Date, signal?: AbortSignal): Promise<Printed> {
    const source = await this.source.load(reportId, now);
    if (!source) throw new Error('report not found');
    const settings = await this.readSettings();
    const contact = settings ? pdfContact(settings) : undefined;
    const minutes = settings?.report_teacher_edit_minutes ?? DEFAULT_MINUTES;
    const { student_id: studentId, lesson_id: lessonId } = source.report;
    const links = await this.feedback.links({ lessonId, studentId }, now);
    const { attachments, public_id: publicId } = source.report;
    const files = pdfFiles({ attachments, origin: links.origin, publicId });
    const model = { ...toModel(source, now), contact, files };
    signal?.throwIfAborted();
    const body = await this.renderer.render(
      htmlOf(source, now, model),
      footerLabel({ code: model.student.code, startsAt: model.startsAt, tz: model.tz }),
    );
    return { body, source, links, now, minutes };
  }

  /**
   * Overwrites the object: a re-rendered (edited) report keeps its path (R-REP-04). Same path and
   * messages for v1 and v2 (readyMessages: the link templates once approved). `signal` ends the
   * upload: one that hangs must not land over the next text.
   */
  async store(printed: Printed, signal?: AbortSignal): Promise<Published> {
    const { body, source, links, now, minutes } = printed;
    const { student_id: studentId, lesson_id: lessonId } = source.report;
    // The stored path («minio:…» once MinIO keeps new files, docs/45) is what the report row keeps.
    const path = await this.storage.upload({
      bucket: BUCKETS.reports,
      path: reportPdfPath({ studentId, lessonId }),
      body,
      contentType: 'application/pdf',
      signal,
    });
    if (source.report.paper_quiet) return { path, messages: [] };
    const approved = await this.templates.approved();
    const messages = readyMessages({ source, ...links, now, pdfPath: path, approved, minutes });
    return { path, messages };
  }

  /**
   * The footer's contact and the edit window from settings; a failed read is logged, the built-in
   * contact is printed and the registry's default window is used.
   */
  private async readSettings(): Promise<ReportPdfSettingsValues | null> {
    try {
      return await this.settings.read();
    } catch (e) {
      this.log.warn(`report footer: settings read failed, using the built-in contact: ${e instanceof Error ? e.message : String(e)}`);
      return null;
    }
  }

  /** Frees Chromium between job runs. */
  close(): Promise<void> {
    return this.renderer.close();
  }
}

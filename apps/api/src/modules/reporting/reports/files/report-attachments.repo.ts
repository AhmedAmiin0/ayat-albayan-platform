import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, one } from '@/common/db/errors';
import type { ReportAttachmentView as ReportAttachmentRow } from '@ab/shared';
import {
  packageNOf,
  type ReportFileNameInput,
  slotPackagesOf,
} from '@/modules/reporting/report-pdf';

const COLUMNS = 'id, storage_path, mime, size, created_at' as const;

interface NewAttachment {
  report_id: string;
  storage_path: string;
  mime: string;
  size: number;
  /** null: the teacher wrote through their no-login link and has no account. */
  created_by: string | null;
}

/** report_attachments rows (R-REP-02); the objects live in the report-attachments bucket. */
@Injectable()
export class ReportAttachmentsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** What the PDF's file name is made of (reportFileName), the date in the guardian's zone. */
  async pdfName(input: {
    studentId: string;
    lessonId: string;
  }): Promise<ReportFileNameInput | null> {
    const pair = { lesson_id: input.lessonId, student_id: input.studentId };
    const [studentRes, lessonRes, packageN, packages] = await Promise.all([
      this.db
        .from('students')
        .select('name, code, guardian:guardians(tz)')
        .eq('id', input.studentId)
        .maybeSingle(),
      this.db
        .from('lessons')
        .select('starts_at, rule:schedule_rules(package)')
        .eq('id', input.lessonId)
        .maybeSingle(),
      packageNOf(this.db, pair),
      slotPackagesOf(this.db, input.studentId),
    ]);
    const student = maybe(studentRes);
    const lesson = maybe(lessonRes);
    if (!student?.code || !lesson) return null;
    return {
      student: { name: student.name, code: student.code },
      startsAt: new Date(lesson.starts_at),
      tz: student.guardian.tz,
      trial: lesson.rule?.package === 'trial',
      packageN,
      packages,
    };
  }

  async add(row: NewAttachment): Promise<ReportAttachmentRow> {
    const data = one(await this.db.from('report_attachments').insert(row).select(COLUMNS).single());
    return data;
  }

  /** The attachment, only when it belongs to that report. */
  async get(reportId: string, id: string): Promise<ReportAttachmentRow | null> {
    const data = maybe(
      await this.db
        .from('report_attachments')
        .select(COLUMNS)
        .eq('id', id)
        .eq('report_id', reportId)
        .maybeSingle(),
    );
    return data;
  }

  async remove(id: string): Promise<void> {
    done(await this.db.from('report_attachments').delete().eq('id', id));
  }
}

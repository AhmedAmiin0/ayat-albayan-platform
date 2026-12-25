import type { TablesUpdate } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { pgError } from '@/common/db/errors';
import { renderFrom } from '@/modules/reporting/report-pdf/ready/render-cutoff';
import { ReportPdfSettings } from '@/modules/reporting/report-pdf/report-pdf.settings';
import type { FailedPaper, PaperTurn, WantedPaper } from './report-paper.types';

/** `rendering` too: a process that died while printing leaves it, and the next try goes on. */
const WAITS = ['pending', 'rendering'] as const;
/** Given up again in the same round when the end of the first time was lost: still given up. */
const MAY_FAIL = [...WAITS, 'failed'] as const;

/**
 * lesson_reports.pdf_status as one round sees it. Every write asks for the round again, so an edit
 * in between (a new round) is never overwritten by the paper of the old text.
 */
@Injectable()
export class ReportPaperRepo {
  constructor(
    @Inject(DB) private readonly db: Db,
    @Inject(ReportPdfSettings) private readonly settings: ReportPdfSettings,
  ) {}

  /** null: printed, given up, deleted or asked for again since. */
  async wanted({ report_id: id, round }: PaperTurn): Promise<WantedPaper | null> {
    const { data, error } = await this.db
      .from('lesson_reports')
      .select('submitted_at')
      .eq('id', id)
      .eq('paper_round', round)
      .eq('status', 'submitted')
      .in('pdf_status', WAITS)
      .maybeSingle();
    if (error) throw pgError(error);
    if (!data?.submitted_at) return null;
    const { report_teacher_edit_minutes: minutes } = await this.settings.read();
    return { from: renderFrom(new Date(data.submitted_at), minutes) };
  }

  /** false: the round is over. */
  start(turn: PaperTurn): Promise<boolean> {
    return this.change(turn, { pdf_status: 'rendering', pdf_error: null });
  }

  ready(turn: PaperTurn, path: string): Promise<boolean> {
    return this.change(turn, { pdf_status: 'ready', pdf_path: path, pdf_error: null });
  }

  failed(turn: PaperTurn, code: string): Promise<boolean> {
    return this.change(turn, { pdf_status: 'failed', pdf_error: code }, MAY_FAIL);
  }

  /** Whose report it is, when its PDF failed; null: it has one, waits for one, or is gone. */
  async whose(reportId: string): Promise<FailedPaper | null> {
    const { data, error } = await this.db
      .from('lesson_reports')
      .select('link:lesson_students(student:students(id, name), lesson:lessons(starts_at))')
      .eq('id', reportId)
      .eq('pdf_status', 'failed')
      .maybeSingle();
    if (error) throw pgError(error);
    if (!data) return null;
    const { student, lesson } = data.link;
    return { student, startsAt: new Date(lesson.starts_at) };
  }

  /** Why this very round was given up; null: it was not. */
  async givenUp({ report_id: id, round }: PaperTurn): Promise<string | null> {
    const { data, error } = await this.db
      .from('lesson_reports')
      .select('pdf_error')
      .eq('id', id)
      .eq('paper_round', round)
      .eq('status', 'submitted')
      .eq('pdf_status', 'failed')
      .maybeSingle();
    if (error) throw pgError(error);
    return data?.pdf_error ?? null;
  }

  /** An item for each report that waits without one; says how many. */
  async askMissing(): Promise<number> {
    const { data, error } = await this.db.rpc('ask_missing_report_papers');
    if (error) throw pgError(error);
    return data;
  }

  private async change(
    turn: PaperTurn,
    values: TablesUpdate<'lesson_reports'>,
    from: typeof WAITS | typeof MAY_FAIL = WAITS,
  ): Promise<boolean> {
    const { data, error } = await this.db
      .from('lesson_reports')
      .update(values)
      .eq('id', turn.report_id)
      .eq('paper_round', turn.round)
      .eq('status', 'submitted')
      .in('pdf_status', from)
      .select('id');
    if (error) throw pgError(error);
    return data.length > 0;
  }
}

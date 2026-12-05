import { Injectable, Logger } from '@nestjs/common';
import { firstOrigin } from '@/common/http/public-origin';
import { loadEnv } from '@/config/env/env';
import { ShortLinks } from '@/modules/platform/short-links';
import { FamilyFeedbackLinks } from '@/common/http/family-feedback';
import type { ReportLinks } from './report-feedback-link.types';

interface Pair {
  lessonId: string;
  studentId: string;
}

/** docs/19: never blocks the report; falls back to the long page, then the web address (logged). */
@Injectable()
export class ReportFeedbackLink {
  private readonly log = new Logger(ReportFeedbackLink.name);

  constructor(
    private readonly feedback: FamilyFeedbackLinks,
    private readonly short: ShortLinks,
  ) {}

  /** Never throws: any failure is logged and the academy's web address goes, with no token. */
  async links(pair: Pair, now: Date): Promise<ReportLinks> {
    const origin = firstOrigin(loadEnv().WEB_ORIGIN);
    const none = { feedbackUrl: origin, feedbackToken: null, origin };
    return this.build({ pair, origin }, now).catch((e: unknown) => {
      this.log.warn(`report_ready: feedback link failed (${String(e)}), the web address goes`);
      return none;
    });
  }

  private async build(input: { pair: Pair; origin: string }, now: Date): Promise<ReportLinks> {
    const { pair, origin } = input;
    const link = await this.feedback.forLesson(pair, now);
    if (!link) {
      this.log.warn(
        `report_ready: no feedback link for lesson ${pair.lessonId}, the web address goes instead`,
      );
      return { feedbackUrl: origin, feedbackToken: null, origin };
    }
    const url = `${origin}/feedback/${link.token}`;
    const subject = `${pair.lessonId}:${pair.studentId}`;
    const feedbackUrl = await this.short
      .forTarget({ kind: 'feedback', subject, url, expiresAt: link.expiresAt })
      .catch((e: unknown) => {
        this.log.warn(
          `report_ready: feedback short link failed (${String(e)}), the long link goes`,
        );
        return url;
      });
    return { feedbackUrl, feedbackToken: link.token, origin };
  }
}
